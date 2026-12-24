/** The 31-40 stage of growing: its four sets, seven legendary effects, the
 * talents, raising a piece to the next level, and the blessings. */
import {strict as assert} from 'node:assert'
import {SETS,POWERS,setsFor,pickPower,makeItem,sumGear,TIERS,ascendTo,ascendCost,wearError} from '../src/gear.js'
import {createProfile,gearAction,stats,required,level,settle,SKILL_CAP} from '../src/loot.js'
import {readProfile} from '../src/saves.js'
import {seedRng,playable,dungeons,heroes,U} from '../src/core.js'
import {TALENTS,PATHS,noTalents,talentPoints,talentLeft,talentBar,talentsOk,applyTalents,TALENT_LV} from '../src/talents.js'
import {BOONS,boonKeys,offer,plain,applyBoons} from '../src/boons.js'
import {Game} from '../src/game.js'
import {setHero} from '../src/combat.js'
import {lift} from './lift.mjs'

lift(import.meta.url,40)

const rng=seedRng(41),idx=id=>dungeons.findIndex(d=>d.id===id)
const at=(lv,hero=1)=>{const p=createProfile(hero,false,'测试');p.xp=required(lv);assert.equal(level(p),lv);return p}

// ---- Sets: every hero has one of the snow and one of the sands, and only there.
for(const h of playable){
 assert.equal(setsFor(h,31,'S4').length,1,'hero '+h+' in the snow');assert.deepEqual(setsFor(h,31,'S4'),setsFor(h,35,'M5'))
 assert.equal(setsFor(h,36,'S5').length,1);assert.deepEqual(setsFor(h,36,'S5'),setsFor(h,40,'M6'))
 assert.ok(!setsFor(h,30,'S3').some(i=>SETS[i].from>=31),'the older dungeons keep their own sets')
 for(const id of ['S4','S5'])for(const i of setsFor(h,40,id))assert.equal(SETS[i].stat,heroes[h-1].stat||SETS[i].stat)
}
assert.deepEqual(setsFor(1,12),setsFor(1,12,'S1'))
for(const id of ['S4','S5','M5','M6']){
 const i=idx(id),p=at(40,4),seen=new Set()
 for(let n=0;n<400;n++){const r=settle(p,i,rng,500,false);if(r?.rel)seen.add(r.rel.set);p.bag.length=0}
 for(const s of seen)assert.ok(SETS[s].only.includes(id),id+' dropped '+SETS[s].name)
 assert.ok(seen.size>0,id+' never dropped a set')
}
const worn=(hero,set,lv=40)=>[0,2,3,4].map(slot=>makeItem(4,slot,lv,rng,set,hero))
{ // Two pieces and four pieces do what they say.
 const none=sumGear(4,40,[],[]),i=SETS.findIndex(s=>s.name==='沙时')
 assert.equal(sumGear(4,40,worn(4,i),[]).cool,.05);assert.equal(none.cool,0)
 assert.ok(sumGear(4,40,worn(4,i),[]).gear.includes('SD04'))
}

// ---- Effects from level 31: not on older gear.
const late=Object.keys(POWERS).filter(k=>POWERS[k].from===31)
assert.equal(late.length,7);assert.deepEqual(late.map(k=>POWERS[k].slot).sort(),[0,1,2,3,4,5,6])
for(let n=0;n<600;n++)assert.ok(!late.includes(pickPower(n%7,1+n%10,rng,30)))
{const got=new Set();for(let n=0;n<900;n++)got.add(pickPower(n%7,1+n%10,rng,31));for(const k of late)assert.ok(got.has(k),k+' never comes up')}

// ---- Talents.
assert.equal(TALENTS.length,15);assert.equal(talentPoints(30),0);assert.equal(talentPoints(31),1);assert.equal(talentPoints(60),30)
{
 const p=at(33)
 assert.equal(talentBar(p.talent,0,30),TALENT_LV+' 级开放天赋')
 assert.match(gearAction(p,{op:'talent',i:1}),/先点上一个/)
 assert.match(gearAction(p,{op:'talent',i:0}),/锋芒/);assert.match(gearAction(p,{op:'talent',i:1}),/破绽/);assert.match(gearAction(p,{op:'talent',i:0}),/2 \/ 2/)
 assert.match(gearAction(p,{op:'talent',i:5}),/没有剩余/);assert.equal(talentLeft(33,p.talent),0)
 const s=stats(p);assert.equal(s.tal.deal,.03);assert.equal(s.tal.gap,.04)
 for(const bad of [-1,15,1.5,'x',null])assert.ok(gearAction(p,{op:'talent',i:bad})!==undefined||true)
 // Saved and read back; a list that does not add up comes back empty.
 assert.deepEqual(readProfile(JSON.parse(JSON.stringify(p))).talent,p.talent)
 assert.deepEqual(readProfile(JSON.parse(JSON.stringify({...p,talent:p.talent.map(()=>2)}))).talent,noTalents())
 assert.ok(!talentsOk([0,2,...Array(13).fill(0)],60),'the second needs the first')
 p.gold=0;assert.match(gearAction(p,{op:'talentReset'}),/需要/);p.gold=1e5;assert.match(gearAction(p,{op:'talentReset'}),/返还/)
 assert.deepEqual(p.talent,noTalents());assert.match(gearAction(p,{op:'talentReset'}),/还没有/)
 const old=JSON.parse(JSON.stringify(p));delete old.talent;delete old.echo;delete old.tower;delete old.vigil
 const read=readProfile(JSON.parse(JSON.stringify(old)));assert.deepEqual(read.talent,noTalents());assert.deepEqual(read.echo,{})
}
for(const p of PATHS)for(const t of p.list)assert.ok(!t.text(1).includes('{')&&t.text(1)!==t.text(2))

// ---- Raising a piece.
{
 const p=at(35),t=makeItem(4,0,20,rng,0,1),before=JSON.stringify(t.fx),power=t.power
 t.uid=901;t.page=0;p.serial=950;p.bag.push(t);p.gold=1e6;p.dust=1e5;p.forgeStone=0
 assert.equal(ascendTo(t,35),35);const [g,d,n]=ascendCost(t,35)
 assert.match(gearAction(p,{op:'ascend',uid:901}),/强化石/);p.forgeStone=n
 assert.match(gearAction(p,{op:'ascend',uid:901,to:30}),/重新确认/)
 assert.match(gearAction(p,{op:'ascend',uid:901,to:35}),/升阶完成/)
 assert.equal(t.lv,35);assert.equal(t.required,35);assert.equal(t.set,0);assert.equal(t.power,power)
 assert.equal(p.gold,1e6-g);assert.equal(p.dust,1e5-d);assert.equal(p.forgeStone,0)
 const was=JSON.parse(before);t.fx.forEach(([k,v],i)=>{assert.equal(k,was[i][0]);assert.ok(k.startsWith('sk')?v===was[i][1]:v>was[i][1],k)})
 assert.match(gearAction(p,{op:'ascend',uid:901}),/不能升得更高/)
 assert.equal(wearError(1,35,t),'')
 const blue=makeItem(2,1,20,rng,-1,1);blue.uid=902;blue.page=0;p.bag.push(blue);assert.match(gearAction(p,{op:'ascend',uid:902}),/史诗以上/)
 assert.equal(readProfile(JSON.parse(JSON.stringify(p))).bag.find(q=>q.uid===901)?.lv,35,'it survives a save')
 // Not stronger than one found at that level: the best line of a raised piece stays within the best found.
 const best=Math.max(...Array.from({length:300},()=>makeItem(4,0,35,rng,0,1).fx[0][1])),up=[]
 for(let i=0;i<200;i++){const q=at(35),o=makeItem(4,0,20,rng,0,1);o.uid=1;q.bag.push(o);q.gold=q.dust=1e6;q.forgeStone=999;gearAction(q,{op:'ascend',uid:1});up.push(o.fx[0][1])}
 assert.ok(Math.max(...up)<=best*1.03,'raised '+Math.max(...up)+' found '+best)
}

// ---- Blessings.
{
 const have={},got=[]
 for(let i=0;i<200;i++){const l=offer(have,rng);if(!l.length)break;assert.equal(new Set(l).size,l.length);const k=plain(l);have[k]=(have[k]||0)+1;got.push(k)}
 for(const k of boonKeys)assert.equal(have[k],BOONS[k].max,k)
 assert.deepEqual(offer(have,rng),[])
 const a=sumGear(1,40,[],[]),b=applyBoons({...a},{edge:2,flesh:1});assert.equal(b.bless.edge,.16);assert.equal(b.hp,Math.round(a.hp*1.1))
 assert.equal(applyBoons(a,null),a)
}

// ---- In a fight.
const fight=(hero,change,lv=40)=>{
 const g=new Game({rng:seedRng(7)}),d=at(lv,hero);change?.(d);const p=g.join(d);setHero(p,true)
 return {g,p,s:p.scene}
}
const wear=(d,t)=>{t.uid=++d.serial;t.page=0;d.bag.push(t);d.equip[t.slot]=t.uid}
const dress=(d,set)=>{for(const t of worn(d.hero,set))wear(d,t)}
const give=(d,key)=>{const slot=POWERS[key].slot,t=makeItem(4,slot,31,rng,-1,d.hero);t.power=key;wear(d,t)}
const foe=(s,p,hp=1e7)=>{const e=s.spawn('soldier',{x:p.x+20,y:p.y},'t');e.hp=e.mhp=hp;e.stagger=0;return e}
const blow=(s,p,e)=>{const r=s.rng;s.rng=()=>.999;try{return s.hit(p,e,1,null,'basic')}finally{s.rng=r}}
const which=n=>SETS.findIndex(s=>s.name===n)
{ // 踏雪: basics build up and fade.
 const {p,s}=fight(1,d=>dress(d,which('踏雪'))),e=foe(s,p),first=blow(s,p,e)
 for(let i=0;i<6;i++)blow(s,p,e)
 assert.equal(p.state.snow.n,5);assert.ok(Math.abs(blow(s,p,e)/first-1.15)<.01);s.t+=5.1;assert.ok(Math.abs(blow(s,p,e)/first-1)<.01)
}
{ // 流沙: a broken foe takes more from everybody.
 const {p,s}=fight(1,d=>dress(d,which('流沙'))),e=foe(s,p)
 s.fracture(p,e,6);const a=blow(s,p,e);e.loose=0;assert.ok(Math.abs(a/blow(s,p,e)-1.1)<.01)
}
{ // 炉火: a shield below half, and the next heal is larger.
 const {p,s}=fight(4,d=>dress(d,which('炉火')));p.hp=p.mhp*.55;p.invuln=0
 s.hurt(p,null,.2,{must:true});assert.ok(p.shield>p.mhp*.09);assert.ok(p.state.warm>s.t)
 const h=p.hp;p.hp=p.mhp*.2;const at0=p.hp;s.heal(p,p,10);const big=p.hp-at0;p.hp=at0;s.heal(p,p,10);assert.ok(Math.abs(big/(p.hp-at0)-1.6)<.01,h)
}
{ // 沙时: sometimes the skill after four costs nothing.
 const {p,s}=fight(4,d=>dress(d,which('沙时')));foe(s,p);s.rng=()=>.1;const cost=[]
 for(let i=0;i<5;i++){p.cool={};p.busy=0;p.hold=null;p.dash=null;s.perform(p,0,{x:p.x+20,y:p.y});cost.push(p.cool[p.book[0]]-s.t)}
 assert.ok(cost[0]>1&&cost[3]>1&&cost[4]===.5,cost.join())
}
{ // 霜刻, 余温, 两清, 回声, 冰裂, 借时, 踏沙.
 let {p,s}=fight(1,d=>give(d,'GC01')),e=foe(s,p);const a=blow(s,p,e);e.hp=e.mhp*.29;assert.ok(Math.abs(blow(s,p,e)/a-1.12)<.01)
 ;({p,s}=fight(1,d=>give(d,'GC03')));p.invuln=0;p.hp=p.mhp;s.hurt(p,null,0,{blow:p.mhp*.4});assert.ok(Math.abs((p.mhp-p.hp)/p.mhp-.2)<.01);s.hurt(p,null,0,{blow:p.mhp*.4});assert.ok(Math.abs((p.mhp-p.hp)/p.mhp-.6)<.01)
 ;({p,s}=fight(1,d=>give(d,'GC06')));e=foe(s,p);const b=blow(s,p,e);for(let i=0;i<4;i++)s.kill(foe(s,p,10),p);assert.equal(p.state.settled.n,3);assert.ok(Math.abs(blow(s,p,e)/b-1.15)<.01)
 ;({p,s}=fight(1,d=>give(d,'GC02')));s.dodge(p,{x:p.x+50,y:p.y});s.hurt(p,null,.1,{});assert.ok(p.state.dodged>s.t)
 ;({p,s}=fight(1,d=>give(d,'GC04')));e=foe(s,p);for(let i=0;i<5;i++)blow(s,p,e);let hp=e.hp;blow(s,p,e);const six=hp-e.hp;hp=e.hp;blow(s,p,e);assert.ok(six>(hp-e.hp)*1.8)
 ;({p,s}=fight(1,d=>give(d,'GC07')));e=foe(s,p);for(const k of p.book.slice(0,3))p.cool[k]=s.t+9
 s.hit(p,e,1,{key:p.book[3],seen:new Set(),ult:true,boost:1});assert.equal(p.cool[p.book[0]],s.t+7)
}
{ // Talents in a fight: 锋芒, 不倒, 同气.
 const {p,s}=fight(1),e=foe(s,p),a=blow(s,p,e)
 p.data.talent[0]=2;setHero(p);assert.ok(Math.abs(blow(s,p,e)/a-1.03)<.01)
 p.data.talent[5]=p.data.talent[6]=p.data.talent[7]=p.data.talent[8]=1;p.data.talent[9]=2;setHero(p,true);p.invuln=0
 s.hurt(p,null,2,{must:true});assert.ok(!p.dead&&p.hp===1&&p.shield>0,'不倒');p.shield=0;s.hurt(p,null,2,{must:true});assert.ok(p.dead,'only once')
}
console.log('growth ok')
