/** 十六流派 (src/kits.js): eight heroes, two kits each, five skills and a habit
 * per kit. Every skill is pressed here, and each kit is held to what its page
 * promises. Numbers are measured in kits-bench.mjs and kits-worth.mjs. */
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Game} from '../src/game.js'
import {seedRng,dst,dir,step,heroes,U,debut,jobOf,raidRole,raidAllies,skills,kitOf,MASTERY_LV} from '../src/core.js'
import {STYLES,STYLE_LV,OWN_LV,ownLv,placeOf,handOf,seatOf,seatOfSave,styleOfSave} from '../src/styles.js'
import {moths,MATE} from '../src/kits.js'
import {TALK} from '../src/styletalk.js'
import {level,required,stats,active,legal,ownSkills} from '../src/loot.js'
import {readProfile} from '../src/saves.js'
import {geared} from './runs.mjs'

/** One hero on an emptied floor, foes who neither move nor die, and friends. */
const start=(hero,style=0,{n=1,away=30,lv=40,mates=[],boss=false,crit=0}={})=>{
 const w=new Game({rng:seedRng(7),online:true,marks:false,swarm:false}),join=(h,s)=>{const d=geared(h,lv,3,4,h);d.styles[h-1]=s;const q=w.join(d);w.card(q,w.now()+1e9);return q}
 const p=join(hero,style),pals=mates.map(h=>join(h,0));w.begin([p,...pals],20,false)
 const g=p.scene;for(const m of g.mobs)m.gone=true;w.tick();g.tickMob=function(v){if(v.dash)this.slide(v,1/30)}
 Object.assign(p,{x:356,y:452});pals.forEach((q,i)=>Object.assign(q,{x:330-i*14,y:452}))
 for(const q of [p,...pals]){q.stat={...q.stat,crit,dodge:0,gear:[],tal:null,regen:0};q.invuln=0;q.attackAt=1e9;q.lastHit=1e9;q.party=p.party||1}
 const foes=Array.from({length:n},(_,i)=>Object.assign(g.spawn('moss',{x:p.x+away,y:p.y+(i-(n-1)/2)*14},'none'),{hp:1e8,mhp:1e8,speed:0,elite:false,affix:null,lv,boss,aggro:p.id}))
 const seen=[],fx=g.fx;g.fx=function(type,at,d={}){seen.push({type,...d});return fx.call(this,type,at,d)}
 const run=(sec,each)=>{for(let i=0;i<Math.round(sec*30);i++){for(const q of [p,...pals])q.attackAt=Math.max(q.attackAt,1e9);each?.(i);w.tick();p.mail=[]}}
 const cast=(i,at=foes[0])=>{p.busy=0;p.hold=null;p.cool[p.book[i]]=0;g.cast(p,i,{x:at.x,y:at.y,manual:true})}
 const swing=(v=foes[0])=>{p.attackAt=p.busy=0;g.basic(p,v);const wait=p.attackAt-g.t;run(.5);return wait}
 return {w,p,g,pals,foes,seen,run,cast,swing,X:()=>{p.book[1]=handOf('H'+String(hero).padStart(2,'0')+'X',style);p.loan=p.book.slice()}}
}
const lost=v=>v.mhp-v.hp,fell=(v,fn)=>{const a=v.hp;fn();return a-v.hp},near=(a,b,tol,name)=>assert.ok(Math.abs(a-b)<=tol,name+' '+a.toFixed(3)+' ≠ '+b)
const suffer=(s,q=s.p,ratio=.1,by=s.foes[0])=>{q.hp=q.mhp;q.shield=0;q.ward=null;q.invuln=0;q.hurtAt=0;const a=q.hp;s.g.hurt(q,by,ratio,{});return (a-q.hp)/q.mhp}

// ---- data, words, places ------------------------------------------------------
const ids=new Set()
for(const n of debut){
 const h=heroes[n-1];assert.equal(STYLES[n].length,2);assert.equal(TALK[n].length,2)
 const two=[0,1].map(s=>kitOf(h,s));assert.notEqual(two[0].passiveSkill.id,two[1].passiveSkill.id)
 for(const [s,kit] of two.entries()){
  const all=[kit.passiveSkill,...kit.skills,kit.mastery],c=(s?'K':'H')+String(n).padStart(2,'0')
  assert.deepEqual(all.map(k=>k.id),['P','Q','W','E','R','X'].map(k=>c+k))
  for(const k of all){assert.equal(skills[k.id],k);assert.ok(k.name&&k.detail&&k.icon,k.id);assert.ok(k.detail.length<=78,k.id+' '+k.detail.length);ids.add(k.id);assert.equal(handOf(placeOf(k.id),s),k.id)}
  for(const k of all.slice(1))assert.ok(k.cd>0,k.id)
  const t=TALK[n][s];assert.ok(t.job&&t.use&&t.play&&t.good.length>1&&t.bad.length&&t.want.length>1,c)
 }
 const names=two.flatMap(k=>[...k.skills,k.mastery].map(q=>q.name));assert.equal(new Set(names).size,10,'ten skills, ten names')
 assert.deepEqual(h.skills.map(s=>ownLv(s.id)),OWN_LV);assert.deepEqual(h.second.skills.map(s=>ownLv(s.id)),OWN_LV)
}
assert.equal(ids.size,96)
// The signed design and the game say the same thing.
{const doc=readFileSync('docs/十六流派定稿.md','utf8');for(const id of ids)assert.ok(doc.includes(skills[id].detail),id+' '+skills[id].name+' differs from the signed design')}

// ---- learnt at 10, free, kept by place, never in the middle of a fight ----------
{
 const {w,p}=start(1,0,{lv:9}),gold=p.data.gold
 w.scene(8).enter(p);w.send(p,{op:'gear',action:{op:'style',i:1}});assert.equal(styleOfSave(p.data),0,'nine is too young')
 p.data.xp=required(STYLE_LV);w.send(p,{op:'gear',action:{op:'style',i:1}})
 assert.equal(styleOfSave(p.data),1);assert.equal(p.style,1);assert.equal(p.data.gold,gold);assert.deepEqual(p.book,['K01Q','K01W','K01E','K01R'])
 assert.deepEqual(p.data.books[0],ownSkills(1),'a save keeps places, so an old one still opens')
 p.data.xp=required(MASTERY_LV);w.send(p,{op:'gear',action:{op:'book',ids:['K01Q','K01X','K01E','K01R']}});assert.deepEqual(p.book,['K01Q','K01X','K01E','K01R']);assert.deepEqual(p.data.books[0],['H01Q','H01X','H01E','H01R'])
 assert.deepEqual(active(readProfile(structuredClone(p.data))),['K01Q','K01X','K01E','K01R'])
 w.send(p,{op:'gear',action:{op:'style',i:0}});assert.deepEqual(p.book,['H01Q','H01X','H01E','H01R'],'the same places in the other kit')
 const b=start(1);b.p.engaged=b.g.t+5;b.g.hurt(b.p,b.foes[0],.05);b.w.send(b.p,{op:'gear',action:{op:'style',i:1}});assert.equal(b.p.style,0,'not with blood on the blade')
}
{const {p,cast}=start(12,0,{lv:2});assert.equal(level(p.data),2);cast(2);assert.ok(!(p.cool[p.book[2]]>0),'not learnt yet');p.loan=p.book.slice();cast(2);assert.ok(p.cool[p.book[2]]>0,'the hall lends it')}
// What a kit left standing goes with it when the other is taken up.
{const s=start(1,1);s.cast(0);s.run(.5);assert.ok(s.g.fields.some(f=>f.what==='shield'));s.w.scene(8).enter(s.p);s.p.engaged=0;s.w.send(s.p,{op:'gear',action:{op:'style',i:0}});assert.equal(s.p.state.thrown,undefined)}
// Jobs follow the kit.
{
 assert.equal(jobOf(1),'坦克');assert.equal(jobOf(101),'输出');assert.equal(jobOf(113),'治疗');assert.equal(jobOf(110),'输出')
 assert.equal(raidRole(101),'输出');assert.equal(raidRole(113),'治疗');assert.equal(raidRole(111),'坦克')
 const d=geared(13,20,2,1);d.styles[12]=1;assert.equal(seatOfSave(d),113);assert.equal(seatOf({hero:13,style:0}),13)
 const jobs=list=>list.map(h=>raidRole(h))
 assert.ok(jobs(raidAllies([101])).includes('坦克'),'a 破阵 needs somebody in front')
 assert.ok(jobs(raidAllies([13])).includes('治疗'));assert.ok(!jobs(raidAllies([113])).includes('治疗'))
}

// ---- every one of the eighty, alone and in company, near, far and at nothing ------
let pressed=0
for(const n of debut)for(const style of [0,1])for(const mates of [[],[2,4]])for(const where of ['near','far','none']){
 const s=start(n,style,{n:3,away:where==='far'?95:28,mates,crit:.3}),{p,g}=s
 if(where==='none')for(const v of s.foes)v.gone=v.dead=true
 for(let i=0;i<5;i++){
  if(i===4)s.X()
  const slot=i===4?1:i,key=p.book[slot];p.hp=p.mhp*.5;s.pals.forEach(q=>q.hp=q.mhp*.4);p.dash=null
  const before=s.seen.length;s.cast(slot,where==='none'?{x:p.x+40,y:p.y}:s.foes[1]);s.run(i===3?5:2.2)
  const told=s.seen.slice(before);assert.ok(Number.isFinite(p.x+p.y+p.hp)&&!p.state.charge,key)
  if(told.some(e=>e.type==='cast'))pressed++
  else assert.ok(where!=='near'||key.endsWith('X')&&!mates.length||/^K07[WX]$/.test(key)||key==='K08W',key+' does nothing '+where)
  assert.ok(g.pending.length<400&&g.fields.length<12,key+' leaves things behind')
 }
 s.run(11);assert.ok(g.fields.filter(f=>f.what).length===0,n+' '+style+' ground is cleared')
}
assert.ok(pressed>440,'casts seen '+pressed)

// ---- 龙骁 ---------------------------------------------------------------------
{ // 守阵: turns them, blocks in front, a door friends stand behind.
 const s=start(1,0,{n:3,mates:[9]}),[v]=s.foes,q=s.pals[0];s.foes.forEach(u=>u.taunt=0);s.cast(0);s.run(.2);assert.ok(s.foes.every(u=>u.taunt===s.p.id))
 const plain=suffer(start(1));const b=start(1);b.cast(1);b.run(.1);near(suffer(b)/plain,.35,.03,'列盾 in front')
 b.run(3);b.p.a=dir(b.p,b.foes[0])+Math.PI;const back=start(1);back.cast(1);back.foes[0].x=back.p.x-30;back.run(.1);near(suffer(back)/plain,1,.05,'not from behind')
 const free=suffer(s,q);s.cast(3,v);s.run(.2);q.x=s.p.x-20;near(suffer(s,q)/free,.6,.04,'behind the door');q.x=s.p.x+50;near(suffer(s,q)/free,1,.05,'before it')
 const m=start(1,0,{mates:[9]});Object.assign(m.pals[0],{x:420,y:470,shield:0});m.cast(2,m.pals[0]);m.run(.5);assert.ok(dst(m.p,m.pals[0])<30&&m.pals[0].shield>0&&m.p.shield>0,'援阵')
 const c=start(1),hit=()=>fell(c.foes[0],()=>c.swing());const a=hit();c.g.hurt(c.p,c.foes[0],.05,{});const hard=hit();assert.ok(hard>a*1.6,'说到做到');assert.ok(hit()<hard*.8,'once')
}
{ // 破阵: the shield in hand or on the ground.
 const s=start(1,1,{n:2}),{p}=s,held=suffer(s);s.cast(0);s.run(.4);assert.ok(p.state.thrown.until>s.g.t&&s.g.fields.some(f=>f.what==='shield'));near(suffer(s)/held,1.1/.85,.03,'离手')
 const claws=off=>{const t=start(1,1);if(off){t.cast(0);t.run(.4)}return fell(t.foes[0],()=>{t.cast(1);t.run(.8)})};near(claws(1)/claws(0),.65/.45,.04,'龙爪')
 s.cast(1);s.run(.5);assert.ok(p.cool.K01W>s.g.t);s.cast(2);s.run(.4);assert.ok(!p.state.thrown&&!(p.cool.K01W>s.g.t)&&p.shield>0,'picked up, claws ready')
 s.cast(0);s.run(8.4);assert.ok(!p.state.thrown,'it comes back by itself')
}
// ---- 顾山茶 -------------------------------------------------------------------
{ // 花城: petals, half a shield for herself, and she bears half of a friend's pain.
 const s=start(11,0,{n:2,mates:[9]}),{p,g}=s,q=s.pals[0]
 q.hp=q.mhp*.5;let burst=0;for(let i=0;i<10;i++){p.hp=p.mhp*.5;const was=q.hp;g.hurt(p,s.foes[0],.01,{});s.run(.2);if(q.hp>was+p.mhp*.03)burst++}assert.equal(burst,1,'ten blows, one burst')
 p.shield=q.shield=0;s.cast(1,q);s.run(.1);near(q.shield/p.shield,2,.02,'守护之誓');near(q.shield/p.mhp/(1+p.stat.heal),.14,.01,'a share of her life')
 const t=start(11,0,{mates:[9]}),o=t.pals[0];t.X();const free=suffer(t,o);t.cast(1,o);t.p.hp=t.p.mhp;const cut=suffer(t,o);near(cut/free,.5,.03,'half');assert.ok(t.p.hp<t.p.mhp);t.run(5.2);near(suffer(t,o)/free,1,.03,'over')
 const near1=start(11,0,{mates:[9]}),far=start(11,0,{mates:[9]});far.pals[0].x-=200;near(suffer(near1,near1.pals[0])/suffer(far,far.pals[0]),.9,.02,'留瓣')
}
{ // 带刺: pays back by armour, more when open.
 const back=(open,arm)=>{const t=start(11,1,{n:2});if(arm)t.p.stat.arm*=2;if(open){t.cast(1);t.run(.1)}return fell(t.foes[0],()=>{t.g.hurt(t.p,t.foes[0],.05,{});t.run(.1)})}
 const a=back();assert.ok(a>0);near(back(1)/a,2.2,.05,'敞怀');assert.ok(back(0,1)>a*1.3,'armour is the thorn')
 const s=start(11,1,{n:3,away:60});s.cast(0);s.run(.6);assert.ok(s.foes.every(v=>dst(v,s.p)<32&&v.taunt===s.p.id),'缠根')
}
// ---- 裴燃 ---------------------------------------------------------------------
{ // 快刀: warms up, cools down, mends as it turns, dashes twice.
 const s=start(12,0,{away:22}),{p,g}=s,first=s.swing();for(let i=0;i<9;i++)s.swing();assert.equal(p.stack,8);const hot=s.swing();near(hot/first,1/1.32,.06,'八层');s.run(3.4);assert.ok(s.swing()>hot*1.15,'cold again')
 Object.assign(s.foes[0],{x:p.x+22,y:p.y});p.hp=p.mhp*.5;const hp=p.hp;s.cast(1);s.run(1);assert.ok(p.hp>hp+p.mhp*.03,'回风斩')
 const d=start(12,0,{away:40});d.cast(2);d.run(.5);assert.ok(!(d.p.cool.H12E>d.g.t),'once more');assert.equal(d.p.stack,8);d.g.cast(d.p,2,{x:d.p.x+50,y:d.p.y,manual:true});d.run(.5);assert.ok(d.p.cool.H12E>d.g.t+4,'only twice')
 const x=start(12,0,{away:22});x.X();x.cast(0);x.run(.5);assert.ok(x.p.cool.H12Q>x.g.t);x.cast(1);x.run(.4);assert.ok(!(x.p.cool.H12Q>x.g.t),'收刀')
}
{ // 重刀: draw and let go; full it cannot miss its mark; light blows do not stop it.
 const s=start(12,1,{away:24}),{p,g}=s;assert.ok(s.swing()>start(12,0,{away:24}).swing()*1.2,'slow')
 const back=()=>Object.assign(s.foes[0],{x:p.x+24,y:p.y});back();const tap=fell(s.foes[0],()=>{s.cast(0);s.run(.3);g.cast(p,0,{x:s.foes[0].x,y:s.foes[0].y,manual:true});s.run(.2)}),full=fell(s.foes[0],()=>{back();s.cast(0);s.run(1.3)});assert.ok(full>tap*3,'蓄满 '+full/tap)
 assert.ok(s.seen.some(e=>e.type==='number'&&e.style==='crit'),'a full one always bites')
 s.cast(0);s.run(.2);g.hurt(p,s.foes[0],.02,{stun:.4});assert.ok(!(p.stun>g.t),'not thrown out');s.run(1.2)
 const w=start(12,1),free=suffer(start(12,1));w.cast(1);w.run(.1);near(suffer(w)/free,.4,.03,'架刀')
 const r=start(12,1,{away:24});r.cast(3);r.run(5);assert.ok(r.seen.filter(e=>e.type==='number'&&e.style==='crit').length>=4,'开炉')
}
// ---- 黎晓 ---------------------------------------------------------------------
{ // 穿云: stands, aims, one.
 const shot=walk=>{const t=start(9,0,{away:90});t.p.input=walk?{mx:0,my:1}:{};t.run(.4);return fell(t.foes[0],()=>{t.cast(0);t.run(.5)})}
 near(shot(0)/shot(1),1.25/1.05,.03,'站定')
 const plain=start(9,0,{away:90}),leap=start(9,0,{away:90}),a=fell(plain.foes[0],()=>{plain.cast(0);plain.run(.5)});leap.cast(2);leap.run(.6);const b=fell(leap.foes[0],()=>{leap.cast(0);leap.run(.5)});near(b/a,1.6,.05,'轻羽步')
 const line=start(9,0,{n:2,away:60});line.foes[1].x+=60;line.foes.forEach(v=>v.y=line.p.y);line.cast(0);line.run(.6);assert.ok(lost(line.foes[0])>lost(line.foes[1])*1.7&&lost(line.foes[1])>0,'through one, into the next')
}
{ // 散雨: shoots on the run, arrows left standing, all of them pulled.
 const s=start(9,1,{n:3,away:80}),{p,g}=s;for(let i=0;i<4;i++){s.cast(0,s.foes[i%3]);s.run(.4)}assert.equal(g.fields.filter(f=>f.what==='stake').length,3);assert.equal(p.stack,3)
 s.cast(1);s.run(.5);assert.equal(g.fields.filter(f=>f.what==='stake').length,0);assert.ok(s.foes.some(v=>v.stun>g.t));assert.equal(p.stack,0)
 const walk=style=>{const t=start(9,style,{away:80}),{p,g,w}=t;p.attackAt=0;let n=0;const hit=g.hit;g.hit=function(...a){n++;return hit.apply(this,a)};for(let i=0;i<75;i++){p.input={mx:i%30<15?1:-1,my:0,attack:true,aim:{x:t.foes[0].x,y:t.foes[0].y}};w.tick()}return n}
 assert.ok(walk(1)>=3,'on the run '+walk(1))
}
// ---- 温雪 ---------------------------------------------------------------------
{ // 风雪: cold piles up, freezes, bursts to the side; a chief only cracks.
 const s=start(8,0,{n:2,away:60}),[v,o]=s.foes,{g,p}=s;let n=0;while(!(v.iced>g.t)&&n<9){n++;g.hit(p,v,.05,{key:'H08Q',seen:new Set()})}assert.ok(n>=3&&n<=5,'层 '+n);assert.ok(v.stun>g.t&&lost(o)>0)
 const b=start(8,0,{away:60,boss:true});for(let i=0;i<12;i++)b.g.hit(b.p,b.foes[0],.05,{key:'H08Q',seen:new Set()});assert.ok(!(b.foes[0].stun>b.g.t),'a chief is not frozen');assert.ok(b.seen.some(e=>e.type==='shatter'))
}
{ // 流火: burns on, and all of it can be taken at once.
 const s=start(8,1,{away:60}),[v]=s.foes,now=fell(v,()=>{s.cast(0);s.run(.5)}),later=fell(v,()=>s.run(7));assert.ok(later>now*.7&&later<now*1.3,'余温 '+later/now);near(fell(v,()=>s.run(2)),0,1,'burnt out')
 for(let i=0;i<3;i++){s.cast(0);s.run(.4)}const left=v.embers.get(s.p.id).left,pop=fell(v,()=>{s.cast(1);s.run(.1)});assert.ok(pop/s.p.stat.power>left*1.4,'化开');assert.ok(!v.embers.has(s.p.id))
 const cold=s.p.cool.K08W=0;s.p.busy=0;s.g.cast(s.p,1,{x:v.x,y:v.y,manual:true});assert.ok(s.p.cool.K08W<s.g.t+1,'nothing to take: nothing spent')
 const r=start(8,1,{n:3,away:60});r.cast(3);r.run(.3);r.cast(0);assert.ok(r.p.cool.K08Q<=r.g.t+1.01);r.run(3);assert.ok(lost(r.foes[0])>0&&lost(r.foes[2])>0,'燎原 spreads')
}
// ---- 龙小月 -------------------------------------------------------------------
{ // 蛾群: four, more by gear; the marked one first.
 const s=start(13,0,{n:3,away:60}),{p,g}=s;p.engaged=1e9;s.run(7,()=>{p.companionAt=0});const own=()=>g.pets.filter(q=>q.owner===p).length;assert.equal(own(),moths(p));assert.ok(moths(p)>=4)
 p.stat.skill=[1,1,0,0];assert.equal(moths(p),6);p.stat.skill=[9,9,9,9];assert.equal(moths(p),8)
 const was=s.foes.map(v=>v.hp);s.cast(0,s.foes[2]);s.run(5);const d=s.foes.map((v,i)=>was[i]-v.hp);assert.ok(d[2]>d[0]+d[1],'蛾印 '+d)
 const free=suffer(s,p,.1,s.foes[0]),soft=suffer(s,p,.1,s.foes[2]);near(soft/free,.92,.02,'its blows are softer')
}
{ // 引灯: a lamp for whoever is worst off.
 const s=start(13,1,{mates:[9,12]}),[a,b]=s.pals;assert.equal(moths(s.p),0);a.hp=a.mhp*.9;b.hp=b.mhp*.2;const ha=a.hp,hb=b.hp;s.run(2.1);assert.ok(b.hp-hb>s.p.stat.power*.3&&a.hp-ha<s.p.stat.power*.1,'the worst off')
 const mend=x=>{const t=start(13,1,{mates:[9]}),q=t.pals[0];q.hp=q.mhp*x;t.p.state.lamp=-99;const was=q.hp;t.cast(1,q);t.run(.1);return q.hp-was};near(mend(.3)/mend(.4),2,.05,'回魂铃')
}
// ---- 柳行歌 -------------------------------------------------------------------
{ // 合奏: what she has, the others have too.
 const s=start(7,0,{mates:[12]}),q=s.pals[0],{g,p}=s;p.stat.crit=.3;s.run(.6);assert.ok(q.state.lentCrit?.n>.1&&q.state.lentHaste?.n>0,'和声')
 const one=()=>fell(s.foes[0],()=>g.hit(q,s.foes[0],1,null,'soft'));q.stat.crit=0;q.state.lentCrit=null;const a=one();s.cast(3);s.run(3.3);q.state.lentCrit=null;const b=one();assert.ok(b>a*1.15,'巡游终章 '+b/a)
 const early=start(7,0,{mates:[12]});early.cast(3);early.run(.4);early.g.cast(early.p,3,{x:early.foes[0].x,y:early.foes[0].y,manual:true});early.run(.2);assert.ok(early.p.state.finale.n<p.state.finale.n,'the longer, the more')
}
{ // 独奏: notes, and all of them back.
 const s=start(7,1,{away:60}),{p}=s;const out=n=>{p.stack=n;return fell(s.foes[0],()=>{s.cast(1);s.run(.6)})};const two=out(2),five=out(5);assert.ok(five>two*3,'回弦 '+five/two);assert.equal(p.stack,0)
 p.cool.K07W=0;p.busy=0;s.g.cast(p,1,{x:s.foes[0].x,y:s.foes[0].y});assert.ok(p.cool.K07W<s.g.t+1,'nothing to call back')
 s.cast(3);assert.equal(p.stack,5);s.cast(0);assert.equal(p.stack,5,'five at most')
}
// ---- 苏音 ---------------------------------------------------------------------
{ // 愈歌: everybody, all the time.
 const s=start(10,0,{mates:[9,12]});for(const q of [s.p,...s.pals])q.hp=q.mhp*.4;const was=s.pals.map(q=>q.hp);s.run(3.2);assert.ok(s.pals.every((q,i)=>q.hp>was[i]),'潮息')
 s.cast(3);const now=s.pals.map(q=>q.hp);s.run(.2);assert.ok(s.pals.every((q,i)=>q.hp>now[i]+s.p.stat.power),'深海安可')
 s.X();s.cast(1,s.pals[0]);s.run(.1);for(const q of [s.p,...s.pals])q.hp=100;s.g.heal(s.p,s.pals[0],200);assert.ok(s.p.hp>150&&s.p.hp<s.pals[0].hp,'合唱')
}
{ // 浪歌: what it throws against something is hurt once more.
 const s=start(10,1,{n:3,away:50});s.foes.forEach((v,i)=>{v.x=s.p.x+40+i*22;v.y=s.p.y});const x=s.foes.map(v=>v.x);s.cast(0,s.foes[2]);s.run(.6);assert.ok(s.foes.some((v,i)=>v.x>x[i]+8),'pushed');assert.ok(s.seen.some(e=>e.type==='break'),'撞岸')
 const b=start(10,1,{boss:true,away:50});Object.assign(b.foes[0],{tough:100,mtough:100});const at=b.foes[0].x;b.cast(0);b.run(.5);assert.equal(b.foes[0].x,at);assert.ok(b.foes[0].tough<100,'a chief stands, and cracks')
}
// Foes learn: the same hold again is shorter, and a duel has the first kit only.
{
 const s=start(8,0,{away:40}),[v]=s.foes,got=[];for(let i=0;i<4;i++){v.stun=0;s.g.daze(v,2);got.push(+(Math.max(0,v.stun-s.g.t)).toFixed(2));s.run(got.at(-1)+.05)}assert.ok(got[1]<got[0]||got[2]<got[0],'held '+got)
 const a=start(1,1),b=start(12,1);a.p.data.trial=b.p.data.trial=false;a.w.duels.spar(a.p,b.p);assert.deepEqual(a.p.book,ownSkills(1));assert.equal(a.p.style,0)
}
console.log('十六流派通过：96 招逐个放过；十级学会，免费换；每派的看家本事都按稿子生效；决斗只用第一套。')
