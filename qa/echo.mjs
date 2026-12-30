/** 共鸣: who may start which step, what it does to foes, what it pays. */
import {strict as assert} from 'node:assert'
import {createProfile,settle,required,level} from '../src/loot.js'
import {readProfile} from '../src/saves.js'
import {seedRng,dungeons} from '../src/core.js'
import {routes} from '../src/world.js'
import {ECHO_LV,ECHO_MAX,echoTop,echoStep,echoHp,echoHit,echoLift,echoPay,echoText,echoGain} from '../src/echo.js'
import {Game} from '../src/game.js'
import {lift} from './lift.mjs'

lift(import.meta.url,40)
const idx=id=>dungeons.findIndex(d=>d.id===id),rng=seedRng(3)
const hero=(lv,id=1)=>{const p=createProfile(id,false,'测试');p.xp=required(lv);p.card=9e15;return p}
const open=(p,id='S3')=>echoTop(p,idx(id),id,level(p))
// Not before level 31, not before the dungeon was beaten, then one step at a time.
let p=hero(ECHO_LV-1);p.wins[idx('S3')]=1;assert.equal(open(p),0)
p=hero(31);assert.equal(open(p),0);p.wins[idx('S3')]=1;assert.equal(open(p),1);assert.equal(open(p,'S1'),0)
p.echo.S3=4;assert.equal(open(p),5);p.echo.S3=ECHO_MAX;assert.equal(open(p),ECHO_MAX)
for(const [ask,got] of [[3,3],[99,10],[-2,0],['x',0],[2.7,2],[undefined,0],[NaN,0]])assert.equal(echoStep(p,idx('S3'),'S3',31,ask),got)

// The same dungeon, step 0 and step 5: health, blows, bursts, a quicker boss.
const start=(lv,id,echo,best=9)=>{
 const d=hero(lv);d.wins[idx(id)]=1;if(best)d.echo[id]=best
 const g=new Game({rng:seedRng(9)}),q=g.join(d);g.travel(q,routes[id][0],false,2,echo);return {g,q,s:q.scene}
}
const a=start(40,'S3',0),b=start(40,'S3',5)
assert.equal(a.s.run.echo,0);assert.equal(b.s.run.echo,5);assert.equal(b.s.run.origin,routes.S3[0])
const hp=s=>s.mobs[0].mhp/1
assert.ok(Math.abs(hp(b.s)/hp(a.s)/(echoHp(5)*echoLift('S3',40))-1)<.35,'foes grow')
{const x=a.s.spawn('soldier',a.q,'t').mhp,y=b.s.spawn('soldier',b.q,'t').mhp;assert.ok(Math.abs(y/x/(echoHp(5)*echoLift('S3',40))-1)<.01)}
assert.ok(echoLift('S3',40)>1.3&&echoLift('S5',37)===1&&echoLift('S1',20)===1)
{ // What hits, hits harder by the step alone.
 const hit=({s,q})=>{q.invuln=0;q.hp=q.mhp;const e=s.mobs[0];s.hurt(q,e,.1,{});return q.mhp-q.hp}
 assert.ok(Math.abs(hit(b)/hit(a)-echoHit(5))<.02)
}
{ // From the third step an ordinary foe bursts; before it does not.
 const low=start(40,'S3',2)
 for(const [r,n] of [[low,0],[b,1]]){r.s.threats=[];const e=r.s.spawn('soldier',r.q,'t');r.s.kill(e,r.q);assert.equal(r.s.threats.length,n)}
}
{const r=start(40,'S3',9);assert.equal(r.s.thin,.7);assert.equal(start(40,'S3',8).s.thin,undefined)}
{const r=start(40,'S3',7,3);assert.equal(r.s.run.echo,4,'no jumping ahead')}

// Pay: more of everything, once more for a step passed the first time.
p=hero(40);const i=idx('S3');p.wins[i]=3;p.bag.length=0
let week=1;const pay=(i,echo=0,seconds=300)=>settle(p,i,{rng,seconds,solo:true,echo,week:week++})
const flat=pay(i),r=pay(i,4)
assert.equal(r.gold,Math.round(dungeons[i].gold*3*echoPay(4).share));assert.equal(r.bless-flat.bless,echoPay(4).bless);assert.ok(r.step&&p.echo.S3===4&&r.echo===4);assert.equal(flat.echo,undefined)
assert.equal(pay(i,4).step,false);pay(i,2);assert.equal(p.echo.S3,4)
let orange=[0,0];for(let n=0;n<3000;n++)for(const [k,e] of [[0,0],[1,10]])if(pay(i,e).prize.rank===4)orange[k]++
assert.ok(orange[1]>orange[0]*2.4,orange.join())
// Gear from an old dungeon stops growing past level 30 unless 共鸣 is on.
assert.equal(pay(idx('S1'),0,60).prize.lv,30);assert.equal(pay(idx('S1'),1,60).prize.lv,40);assert.equal(pay(idx('S5'),0,60).prize.lv,40)
assert.deepEqual(readProfile(JSON.parse(JSON.stringify({...p,bag:[],equip:p.equip.map(()=>0)}))).echo,p.echo)
assert.match(echoText(10),/炸开.*出手更快.*血药/);assert.ok(!/炸开/.test(echoText(2)));assert.match(echoGain(3),/36%/)
console.log('echo ok')
