/** 野外 PK (src/feud.js): the switch, fault and red names, what falls, safe
 * places and the ways out. Runs the shared world directly, with the wild open. */
import {strict as assert} from 'node:assert'
import {Game,frameDt} from '../src/game.js'
import {createProfile,addItem} from '../src/loot.js'
import {takeAway,losable} from '../src/feud.js'
import {MATS} from '../src/gear.js'
import {PK_OPEN,PK_LV,ORANGE,RED,RED_MAX,CALM,BUSY,SPARE,KEEP,BACK} from '../src/pk.js'
import {heroes} from '../src/core.js'
import {TUNE} from '../src/tune.js'
import {readProfile} from '../src/saves.js'

// The server writes a line per fall; here they would only be noise.
const say=console.log;console.log=t=>{if(!String(t).startsWith('{"pk"'))say(t)}
const now=()=>Date.UTC(2026,11,22,4)
/** Heroes of level 20 standing together in the open, far from any camp. */
const X=1700,Y=840
const world=(heroes,{wild=true,luck=.5,trial=true}={})=>{
 let roll=luck
 const w=new Game({rng:()=>roll,online:true,now,wild}),people=heroes.map((h,i)=>{
  const d=createProfile(h,true);d.trial=false;d.name='甲乙丙丁戊'[i]+'号'
  const p=w.join(d);w.returnHome(p,1);return p
 })
 w.luck=v=>{roll=v}
 people.forEach((p,i)=>place(p,X+i*22,Y));for(const p of people)p.scene.mobs=[]
 run(w,CALM+.2,()=>{for(const p of people)p.scene.mobs=[]})
 people.forEach((p,i)=>place(p,X+i*22,Y))
 return [w,...people]
}
const run=(w,sec,each)=>{for(let t=0;t<sec;t+=frameDt){each?.();for(const p of w.people.values()){p.lastAction=w.time;p.scene.mobs=[]}w.tick()}}
const place=(p,x,y)=>Object.assign(p,p.scene.grid.nearest(x,y),{route:null,dash:null})
const notes=p=>p.mail.filter(m=>m.kind==='note').map(m=>m.text).join('|')
const on=(w,p,v=true)=>{p.pkAt=0;w.send(p,{op:'pk',act:'switch',on:v})}
const blow=(p,q,n=1)=>p.scene.hit(p,q,n)
/** p strikes q down, one honest blow at a time. */
const slay=(p,q)=>{q.shield=0;q.ward=null;q.hp=1;q.stat.tal=null;q.stat.dodge=0;blow(p,q,5);assert.ok(q.dead,'falls')}
const seen=(w,p,q)=>w.snapshot(p).units.find(u=>u.id===q.id)
const save=p=>readProfile(JSON.parse(JSON.stringify(p.data)))

// Closed to players until the release: no switch, no colours, no blows.
{
 assert.equal(PK_OPEN,false,'the wild stays closed until its release')
 const [w,a,b]=world([1,2],{wild:false})
 on(w,a);assert.ok(!a.pk&&!w.snapshot(a).pk)
 const hp=b.hp;blow(a,b);assert.equal(b.hp,hp);assert.equal(a.scene.foes(a).includes(b),false)
}
// The switch: off at first; then blows land on others, never on the party.
{
 const [w,a,b,c]=world([1,2,4]),hp=b.hp
 assert.equal(w.snapshot(a).pk.on,false);assert.ok(w.snapshot(a).pk.wild&&!w.snapshot(a).pk.safe)
 blow(a,b);assert.equal(b.hp,hp,'switch off: nobody is hurt by accident')
 on(w,a);assert.ok(w.snapshot(a).pk.on);assert.ok(seen(w,a,b).foe,'and others become targets');assert.ok(!seen(w,b,a).foe)
 blow(a,b);assert.ok(b.hp<hp)
 w.send(a,{op:'party',act:'create'});w.send(a,{op:'party',act:'invite',id:c.id});w.send(c,{op:'party',act:'accept',party:a.party})
 assert.equal(c.party,a.party);const full=c.hp;blow(a,c);assert.equal(c.hp,full,'the party is safe')
 // Whoever leaves the party cannot be struck, or strike, at once.
 w.send(c,{op:'party',act:'leave'});run(w,.1);blow(a,c);assert.equal(c.hp,full);run(w,31);place(a,X,Y);place(c,X+30,Y);blow(a,c);assert.ok(c.hp<full)
 // The same share of a blow as in a duel; healing counts less in a fight.
 assert.equal(a.scene.temper(a),TUNE.pvpHeal)
}
// Fault: the first blow turns the striker orange, and answering is free.
{
 const [w,a,b,c]=world([1,2,4])
 on(w,a);blow(a,b)
 assert.equal(seen(w,c,a).tint,1);assert.ok(w.snapshot(a).pk.orange<=ORANGE);assert.equal(seen(w,c,b).tint,undefined)
 assert.match(notes(b),/可以还手/);assert.ok(seen(w,b,a).foe,'b may answer with the switch off')
 const hp=a.hp;blow(b,a);assert.ok(a.hp<hp);assert.ok(!w.feud.orange(b),'and stays clean')
 // A passer-by with the switch off strikes an orange name only on purpose.
 const now=a.hp;blow(c,a);assert.equal(a.hp,now);w.send(c,{op:'pk',act:'strike',id:a.id});assert.equal(c.lock,a.id);blow(c,a);assert.ok(a.hp<now)
 slay(b,a);assert.equal(b.data.evil,0,'striking back is no crime');assert.match(notes(b),/击倒了 甲号/)
 // Going for somebody innocent needs the switch.
 w.send(c,{op:'pk',act:'strike',id:b.id});assert.match(notes(c),/先打开攻击开关/)
}
// Red: killing the innocent. It lasts, it fades, faster out in the wild.
{
 const [w,a,b,c]=world([1,2,4])
 on(w,a);slay(a,b)
 assert.equal(a.data.evil,RED);assert.equal(seen(w,c,a).tint,2);assert.match(notes(a),/红名了/);assert.match(notes(b),/报仇/)
 assert.equal(save(a).evil,RED,'the save keeps it')
 assert.ok(w.snapshot(a).pk.red>=RED-1)
 run(w,40);assert.ok(Math.abs(RED-40-a.data.evil)<=2,'a second per second in the wild: '+a.data.evil)
 const was=a.data.evil;run(w,BUSY);w.returnHome(a);const port=a.data.evil;run(w,40);assert.ok(Math.abs(port-10-a.data.evil)<=2,'a quarter of that in port')
 assert.ok(w.snapshot(a).pk.red>a.data.evil*3.9,'the time shown is the time left here')
 w.returnHome(a,1);place(a,X,Y);run(w,CALM+.1);place(a,X,Y);place(c,X+20,Y)
 // Anybody may go for a red name, switch or no switch, and stays clean.
 const hp=a.hp;blow(c,a);assert.equal(a.hp,hp);w.send(c,{op:'pk',act:'strike',id:a.id});blow(c,a);assert.ok(a.hp<hp)
 slay(c,a);assert.equal(c.data.evil,0);assert.ok(!w.feud.orange(c))
 // The same victim again within ten minutes counts double; there is an end to it.
 w.send(a,{op:'use'});w.send(b,{op:'use'});run(w,CALM+.1);place(a,X,Y);place(b,X+20,Y);on(w,a)
 const before=a.data.evil;slay(a,b);assert.ok(Math.abs(a.data.evil-before-RED*2)<=1)
 a.data.evil=RED_MAX-5;w.send(b,{op:'use'});run(w,CALM+.1);place(a,X,Y);place(b,X+20,Y);slay(a,b);assert.equal(a.data.evil,RED_MAX)
 a.data.evil=1;run(w,2);assert.equal(a.data.evil,0);assert.match(notes(a),/红名消退/)
}
// What falls. An innocent loses at most a little and never what is locked;
// a red name loses more, locked or not. Nothing is copied, nothing vanishes.
{
 const things=d=>d.bag.length,[w,a,b]=world([1,2],{luck:0})
 const d=b.data;for(let i=0;i<3;i++)addItem(d,2,i,-1,()=>.4,20)
 for(const t of d.bag)t.lock=true
 on(w,a);for(const k of MATS)d[k]=0;const all=things(d);slay(a,b);assert.equal(things(d),all,'locked things stay');assert.equal(a.scene.drops.size,0)
 for(const t of d.bag)t.lock=false
 // Worn pieces that a stored set also uses leave both, and the save still opens.
 d.sets[b.hero-1][0]={ids:d.books[b.hero-1].slice(),equip:d.equip.slice()};d.bless=40
 w.send(b,{op:'use'});run(w,CALM+.1);place(a,X,Y);place(b,X+20,Y)
 const worn=d.equip.filter(Boolean).length;slay(a,b)
 assert.equal(things(d),all-2,'one from the bag, one from the body');assert.equal(d.equip.filter(Boolean).length,worn-1);assert.equal(d.bless,36)
 assert.equal(a.scene.drops.size,3);assert.equal(save(b).bag.length,all-2);assert.equal(save(b).sets[b.hero-1][0].equip.filter(Boolean).length,worn-1)
 // Not again for a while.
 w.send(b,{op:'use'});run(w,CALM+.1);place(a,X,Y);place(b,X+20,Y)
 const left=things(d);slay(a,b);assert.equal(things(d),left,'spared for '+SPARE+' s')
}
{
 const [w,a,b,c]=world([1,2,4],{luck:0}),g=a.scene
 on(w,a);const all=a.data.bag.length+b.data.bag.length+c.data.bag.length
 slay(a,b);const loot=()=>[...g.drops.values()];assert.equal(loot().length,2)
 assert.equal(w.snapshot(a).drops.length,2);assert.equal(w.snapshot(c).drops.length,0,'the winner has the first half minute')
 const [x,y]=loot();place(c,x.x,x.y);w.send(c,{op:'use',id:x.id});assert.equal(loot().length,2)
 place(a,x.x,x.y);w.send(a,{op:'use',id:x.id});assert.equal(loot().length,1);assert.ok(a.data.bag.at(-1).lock===false)
 run(w,KEEP);assert.equal(w.snapshot(c).drops.length,1,'then it is there for everyone')
 run(w,BACK-KEEP+1);assert.equal(loot().length,0)
 assert.equal(a.data.bag.length+b.data.bag.length+c.data.bag.length,all,'and what nobody took goes back');assert.match(notes(b),/回到了你手里/)
}
{
 // Red: three tries from the bag, locks or not.
 const [w,a,b]=world([1,2],{luck:0}),d=a.data
 for(let i=0;i<4;i++)addItem(d,2,i,-1,()=>.4,20);for(const t of d.bag)t.lock=true
 d.evil=500;const all=d.bag.length;w.send(b,{op:'pk',act:'strike',id:a.id});slay(b,a);assert.equal(d.bag.length,all-4)
 assert.equal(losable(d,false).bag.length,0);assert.ok(losable(d,true).worn.length>0)
 assert.ok(save(a))
 // By the numbers: far more often than an innocent.
 const rate=red=>{let n=0,[w,a,b]=world([1,2]);for(const t of b.data.bag)t.lock=false;for(let i=0;i<8;i++)addItem(b.data,1,i%7,-1,()=>.4,20)
  const keep=JSON.stringify(b.data);let k=0;w.rng=()=>(k=(k*16807+11)%2147483647)/2147483647
  for(let i=0;i<400;i++){b.data=JSON.parse(keep);b.spareUntil=0;n+=w.feud.spill(b,a,red).length}return n/400}
 const calm=rate(false),red=rate(true);assert.ok(calm>.25&&calm<.6&&red>1.4&&red<2.6,'per fall: '+calm+' and '+red)
}
// Safety: camps, gates, newcomers, low levels, dungeons and the port.
{
 const [w,a,b]=world([1,2]);on(w,a);const hp=b.hp
 b.stat.lv=PK_LV-1;blow(a,b);assert.equal(b.hp,hp,'below level '+PK_LV+' nobody is struck');b.stat.lv=20
 a.stat.lv=31;blow(a,b);assert.equal(b.hp,hp,'nor anyone far below');a.stat.lv=20
 const [sx,sy]=b.scene.z.spawn;place(b,sx,sy);place(a,sx+20,sy);assert.ok(w.snapshot(b).pk.safe);blow(a,b);assert.equal(b.hp,hp,'the camp')
 // No hiding there right after striking.
 place(a,X,Y);place(b,X+20,Y);run(w,.6);blow(a,b);const low=b.hp;assert.ok(low<hp)
 place(a,sx,sy);place(b,sx+160,sy);w.feud.bear(b,a,60,true);const at=a.hp;assert.ok(w.feud.camp(a.scene,a)&&!w.feud.camp(b.scene,b));blow(b,a);assert.ok(a.hp<at,'an attacker finds no shelter for '+BUSY+' s')
 run(w,BUSY+.2);place(a,sx,sy);place(b,sx+160,sy);const rest=a.hp;blow(b,a);assert.equal(a.hp,rest)
 // Up again, or just arrived: a moment of peace.
 place(a,X,Y);place(b,X+20,Y);on(w,a);slay(a,b);w.send(b,{op:'use'});assert.ok(!b.dead);place(b,X+20,Y);const up=b.hp;blow(a,b);assert.equal(b.hp,up)
 w.returnHome(a);w.returnHome(b);run(w,CALM+1);a.x=b.x+10;a.y=b.y;const safe=b.hp;blow(a,b);assert.equal(b.hp,safe,'the port')
 const low2=createProfile(1);low2.name='新人';const n=w.join(low2);on(w,n);assert.ok(!n.pk);assert.match(notes(n),/20 级以后/)
}
// A world that has just started holds nobody back.
{
 const w=new Game({online:true,now,wild:true}),d=createProfile(1,true);d.trial=false;d.name='早客';const p=w.join(d);w.returnHome(p,1);p.canTravel=0;w.send(p,{op:'return'});assert.equal(p.scene.z.id,8)
}
// Ways out: no leaving, switching off or dropping the line in mid-fight.
{
 const [w,a,b]=world([1,2]);on(w,a);blow(a,b)
 for(const p of [a,b]){w.send(p,{op:'return'});assert.equal(p.scene.z.id,1);assert.match(notes(p),/秒后才能离开/)}
 on(w,a,false);assert.ok(a.pk);run(w,BUSY+.2);on(w,a,false);assert.ok(!a.pk);w.send(b,{op:'return'});assert.equal(b.scene.z.id,8)
}
{
 const [w,a,b]=world([1,2]);on(w,a);blow(a,b);w.disconnect(b)
 const hp=b.hp;run(w,.5);place(a,X,Y);place(b,X+20,Y);blow(a,b);assert.ok(b.hp<hp,'the line drops, the hero stays');run(w,BUSY+1);const after=b.hp;blow(a,b);assert.equal(b.hp,after)
 assert.ok(a.pk);w.disconnect(a);assert.ok(!a.pk,'the switch is off at the next login')
}
// Nobody heals the other side; a trade ends when the blows begin.
{
 const [w,a,b,c]=world([4,2,1]);on(w,a);blow(a,b)
 assert.ok(!a.scene.friends(a).includes(b)&&!b.scene.friends(b).includes(a)&&b.scene.friends(b).includes(c)===true)
 b.hp=b.mhp*.5;const hp=b.hp;a.scene.heal(a,b,999);assert.equal(b.hp,hp)
}
{
 const [w,a,b]=world([1,2]);w.send(a,{op:'trade',act:'ask',id:b.id});w.send(b,{op:'trade',act:'accept',id:a.id});assert.ok(a.trade)
 on(w,a);blow(a,b);assert.ok(!a.trade&&!b.trade)
 // A duel inside the port and the matches keep their own rules.
 assert.ok(takeAway(b.data,b.data.bag[0]));assert.equal(takeAway(b.data,{uid:-1}),false)
}
// Every hero's skills work on a rival out here, and none of them breaks.
for(const h of heroes.map((_,i)=>i+1)){
 const [w,a,b]=world([h,2]);on(w,a);b.stat.dodge=0;let dealt=0;w.rng=Math.random
 const hurt=a.scene.hurt.bind(a.scene);a.scene.hurt=(p,...r)=>{const n=hurt(p,...r);if(p===b)dealt+=n||0;p.hp=p.mhp;return n}
 for(let r=0;r<2;r++)for(let i=0;i<4;i++){place(b,a.x+26,a.y);a.cool={};a.busy=0;w.send(a,{op:'go',id:b.id});w.send(a,{op:'cast',i,x:b.x,y:b.y});run(w,1.2)}
 assert.ok(dealt>0,'hero '+h+' does damage')
}
console.log('PASS wild PK: switch, fault, red names, losses, safe places, ways out, every hero')
