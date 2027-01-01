/** 招式变体 of the seven heroes besides 裴燃 (forks.mjs): every choice does
 * what its card says, and none is worth much more than the other of its pair.
 *   node qa/forks-seven.mjs [hero...] */
import assert from 'node:assert/strict'
import {Game} from '../src/game.js'
import {seedRng,U,step,dst} from '../src/core.js'
import {FORKS} from '../src/forktalk.js'
import {FORKED} from '../src/forks.js'
import {moths} from '../src/stylecast.js'
import {geared} from './runs.mjs'
import {bench} from './styles-bench.mjs'

const only=process.argv.slice(2).map(Number),seen=new Set()
const fight=(hero,style,i,n,mates=0)=>{
 const w=new Game({rng:seedRng(5),online:true,marks:false,swarm:false}),join=(h,s,f)=>{const d=geared(h,40,3,6,h);d.styles[h-1]=s;d.forks={[h+'.'+s]:f};const q=w.join(d);w.card(q,w.now()+1e9);return q}
 const f=[0,0,0,0,0];if(n)f[i]=n
 const p=join(hero,style,f),friends=Array.from({length:mates},()=>join(12,0,[0,0,0,0,0]));w.begin([p,...friends],20,false)
 const g=p.scene;for(const m of g.mobs)m.gone=true
 w.tick();Object.assign(p,{x:356,y:452});friends.forEach((q,j)=>Object.assign(q,{x:376+j*16,y:440}));for(const q of [p,...friends])q.stat.crit=0
 const mob=(r,a=Math.PI/2,o={})=>Object.assign(g.spawn('moss',step(p,a,r*U),'none'),{hp:1e9,mhp:1e9,stun:1e9,aggro:p.id,lv:40,elite:false,affix:null,...o})
 // Nobody strikes by themselves here: only what is called counts.
 const run=s=>{for(let k=0;k<s*30;k++){for(const q of [p,...friends])q.attackAt=1e9;w.tick();p.mail=[]}}
 const v=mob(2),cast=(k,o=v)=>{p.busy=0;p.hold=null;p.cool[p.book[k]]=0;g.cast(p,k,{x:o.x,y:o.y,manual:true})}
 const low=(q,x)=>{q.hp=q.mhp*x;q.lastHit=g.t+1e6}
 return {w,g,p,v,mob,run,cast,friends,low,f}
}
const lost=(v,fn)=>{const a=v.hp;fn();return a-v.hp},gain=(q,fn)=>{const a=q.hp;fn();return q.hp-a}
const harm=(t,q=t.p)=>{q.invuln=0;q.shield=0;q.block=0;q.ward=0;const hp=q.hp;t.g.hurt(q,t.v,.2,{must:false});return hp-q.hp}
const near=(a,b,k,name)=>assert.ok(Math.abs(a/b-k)<.04*k,name+' '+(a/b).toFixed(3)+' wanted '+k)
/** way, slot, choice, and what must be true; f(0) is the same way without it. */
const check=(hero,style,i,n,fn)=>{if(only.length&&!only.includes(hero))return
 const key=[hero,style,i,n].join(),name=FORKS[hero+'.'+style][i][n-1][0];seen.add(key)
 fn((k=n,mates=0)=>fight(hero,style,i,k,mates),name)}
/** The same number with and without it, by how much it grows. */
const grows=(hero,style,i,n,k,measure,mates=0)=>check(hero,style,i,n,(make,name)=>near(measure(make(n,mates)),measure(make(0,mates)),k,name))
const more=(hero,style,i,n,measure,mates=0)=>check(hero,style,i,n,(make,name)=>{const a=measure(make(n,mates)),b=measure(make(0,mates));assert.ok(a>b*1.03+1e-9,name+' '+a+' / '+b)})
const less=(hero,style,i,n,measure,mates=0)=>check(hero,style,i,n,(make,name)=>{const a=measure(make(n,mates)),b=measure(make(0,mates));assert.ok(a<b*.99-1e-9,name+' '+a+' / '+b)})
const deal=(k,sec,o)=>t=>{const v=o?t.mob(...o):t.v;return lost(v,()=>{t.cast(k,t.v);t.run(sec)})}
const stagger=(k,sec=.7)=>t=>{Object.assign(t.v,{elite:true,tough:500,mtough:500});t.cast(k);t.run(sec);return 500-t.v.tough+.001}
const dazed=(k,sec)=>t=>{t.v.stun=0;t.cast(k);t.run(sec);return Math.max(0,t.v.stun-t.g.t)}
const shield=(k,sec=.5,who=t=>t.p)=>t=>{t.cast(k);t.run(sec);return who(t).shield/who(t).mhp+.0001}
const heals=(k,sec,who=t=>t.p,x=.3)=>t=>{t.low(t.p,x);t.friends.forEach((q,j)=>t.low(q,x-.1+j*.02));return gain(who(t),()=>{t.cast(k);t.run(sec)})+.001}
const state=(k,key,sec=.3,who=t=>t.p)=>t=>{t.cast(k);t.run(sec);return Math.max(0,(who(t).state[key]||0)-t.g.t)+.001}
const taken=(k,sec,who=t=>t.p)=>t=>{if(k!=null){t.cast(k);t.run(sec)}return harm(t,who(t))}
const pull=(k,sec,at)=>t=>{const a=t.mob(at,1.9);t.cast(k,t.v);t.run(sec);return dst(a,t.v)}
const mate=t=>t.friends[0],mate2=t=>t.friends[1]
const again=k=>(make,name)=>{const t=make();t.cast(k);t.run(.5);assert.ok(!(t.p.cool[t.p.book[k]]>t.g.t),name);t.g.cast(t.p,k,{x:t.v.x,y:t.v.y,manual:true});t.run(.6);assert.ok(t.p.cool[t.p.book[k]]>t.g.t+2,name+' only twice')}
const slow=(k,sec)=>t=>{t.cast(k);t.run(sec);return (t.v.slow?.n||t.v.slow||0)+.001}
/** One plain blow at a foe, landed. */
const swing=(t,u=t.v)=>{t.p.busy=0;t.p.attackAt=0;t.g.basic(t.p,u);t.run(.3)},blow=(t,u=t.v)=>lost(u,()=>swing(t,u))

// 龙骁
more(1,0,0,1,t=>{t.v.stun=0;t.cast(0);t.run(.3);return Math.max(0,t.v.stun-t.g.t)+.001})
more(1,0,0,2,shield(0,.4))
grows(1,0,1,1,1.5,state(1,'block',0));grows(1,0,1,2,2.2/1.5,deal(1,2.3))
less(1,0,2,1,taken(2,.5));more(1,0,2,2,state(2,'song',.2,mate),1)
grows(1,0,3,1,2,t=>lost(t.v,()=>{t.cast(3);t.run(5.3)}));grows(1,0,3,2,1.5,shield(3,.2,mate),1)
check(1,0,4,1,(make,name)=>{const t=make();assert.ok(t.p.fork[4]===1,name)})
less(1,0,4,2,t=>{t.p.hp=t.p.mhp*.4;return harm(t)})
more(1,1,0,1,stagger(0));more(1,1,0,2,deal(0,.4,[2.4,1.2]))
check(1,1,1,1,(make,name)=>{const n=k=>{const t=make(k);t.p.invuln=0;t.cast(1);t.g.hurt(t.p,t.v,.1,{physical:true});t.run(1.2);return lost(t.v,()=>{t.cast(0);t.run(.4)})};near(n(1),n(0),1.35,name)})
grows(1,1,1,2,2,state(1,'block',0))
check(1,1,2,1,again(2));more(1,1,2,2,dazed(2,.4))
check(1,1,3,1,(make,name)=>{const n=k=>{const t=make(k);t.p.state.fury=t.g.t+9;return lost(t.v,()=>t.g.hit(t.p,t.v,1))};near(n(1),n(0),1.3/1.2,name)})
check(1,1,3,2,(make,name)=>{const n=k=>{const t=make(k);t.p.state.wings=t.g.t+9;return harm(t)};near(n(2),n(0),.7,name)})
grows(1,1,4,1,1.15,t=>{t.v.stagger=t.g.t+5;return lost(t.v,()=>t.g.hit(t.p,t.v,1))})
more(1,1,4,2,t=>{t.low(t.p,.5);return gain(t.p,()=>{for(let k=0;k<6;k++){t.p.busy=0;t.p.attackAt=0;t.g.basic(t.p,t.v);for(let j=0;j<20;j++)t.w.tick()}})+.001})
// 顾山茶
grows(11,0,0,1,1.08,t=>{t.cast(0);t.run(.5);return lost(t.v,()=>t.g.hit(t.p,t.v,1))});more(11,0,0,2,shield(0,.5))
more(11,0,1,1,t=>{t.cast(1);t.run(.2);return Math.min(...t.friends.map(q=>q.shield))+.001},2);grows(11,0,1,2,22/15,shield(1,.2))
more(11,0,2,1,heals(2,.3,mate),1);grows(11,0,2,2,2,state(2,'shell',0))
grows(11,0,3,1,1.6,state(3,'bastion',0));more(11,0,3,2,heals(3,4,mate),1)
const petals=t=>{t.low(t.p,.4);t.p.stack=5;return gain(t.p,()=>{t.g.basic(t.p,t.v);for(let k=0;k<15;k++)t.w.tick()})+.001}
grows(11,0,4,1,2,petals);less(11,0,4,2,t=>harm(t,mate(t)),1)
more(11,1,0,1,dazed(0,.4));more(11,1,0,2,stagger(0))
check(11,1,1,1,(make,name)=>{const n=k=>{const t=make(k);t.p.invuln=0;t.g.guard(t.p,t.p,t.p.mhp,5);return lost(t.v,()=>{t.g.hurt(t.p,t.v,.1,{physical:true});t.run(.1)})};near(n(1),n(0),1.5,name)})
grows(11,1,1,2,1.5,shield(1,.1));grows(11,1,2,1,1.35,deal(2,1));grows(11,1,2,2,2,state(2,'shell',0))
more(11,1,3,1,deal(3,5.2));more(11,1,3,2,heals(3,5.2))
grows(11,1,4,1,1.5,t=>{t.p.invuln=0;return lost(t.v,()=>{t.g.hurt(t.p,t.v,.1,{physical:true});t.run(.1)})});grows(11,1,4,2,2,petals)
// 黎晓
more(9,0,0,1,stagger(0));grows(9,0,0,2,2.5/1.2,deal(0,.5,[5]))
more(9,0,1,1,dazed(1,.8));more(9,0,1,2,deal(1,2.4))
grows(9,0,2,1,1.8,t=>{t.cast(2);t.run(.7);return blow(t)});more(9,0,2,2,t=>{t.cast(2);return Math.max(0,t.p.invuln-t.g.t)+.001})
const dawnBlow=t=>{t.cast(3);return blow(t)};more(9,0,3,1,dawnBlow);grows(9,0,3,2,8/6,state(3,'dawn',.1))
more(9,0,4,1,t=>{t.v.gone=true;return blow(t,t.mob(6.5,-Math.PI/2))});more(9,0,4,2,t=>{t.p.stat.crit=1;swing(t);return Math.max(0,(t.p.state.wind||0)-t.g.t)+.001})
more(9,1,0,1,deal(0,.5,[5,Math.PI/2-.51]));more(9,1,0,2,slow(0,.4))
more(9,1,1,1,deal(1,2.6));less(9,1,1,2,pull(1,.6,4))
more(9,1,2,1,deal(2,.8));check(9,1,2,2,again(2))
more(9,1,3,1,t=>{const u=t.mob(3,1.3);return lost(u,()=>dawnBlow(t))});grows(9,1,3,2,8/6,state(3,'dawn',.1))
more(9,1,4,1,t=>{const l=[t.mob(2.6,1.2),t.mob(2.6,1.9),t.mob(3.2)];const a=l.map(u=>u.hp);swing(t);return l.reduce((s,u,k)=>s+a[k]-u.hp,0)})
more(9,1,4,2,t=>{const u=t.mob(3);t.v.hp=1;return lost(u,()=>{t.g.hit(t.p,t.v,1);t.run(.3)})+.001})
// 温雪
more(8,0,0,1,deal(0,.5,[5.7]));more(8,0,0,2,deal(0,1))
more(8,0,1,1,dazed(1,1.1));more(8,0,1,2,deal(1,2.8))
const burst=t=>{t.cast(2);return lost(t.v,()=>{t.g.endWard(t.p,true);t.run(.2)})}
check(8,0,2,1,(make,name)=>{const n=k=>{const t=make(k);return lost(t.v,()=>t.g.frostNova(t.p))};near(n(1),n(0),2,name)})
grows(8,0,2,2,26/18,t=>{t.cast(2);return t.p.shield/t.p.mhp})
more(8,0,3,1,deal(3,4,[6.6]));more(8,0,3,2,deal(3,4,[2,.4]))
const ice=t=>{Object.assign(t.v,{elite:true,tough:900,mtough:900});return lost(t.v,()=>{for(let k=0;k<12;k++)swing(t)})}
more(8,0,4,1,ice);more(8,0,4,2,ice)
more(8,1,0,1,t=>{t.cast(0);t.run(.4);return (t.v.cold?.n||0)+.001});more(8,1,0,2,deal(0,.4,[3.2]))
grows(8,1,1,1,1.5,t=>{t.cast(1);t.run(.62);return t.v.brittle-t.g.t});more(8,1,1,2,t=>deal(1,.8,[3.5])(t)+.001)
grows(8,1,2,1,2,state(2,'wind',.1));check(8,1,2,2,(make,name)=>{const t=make();t.v.stun=0;t.g.frostNova(t.p);assert.ok(t.v.stun>t.g.t+.8&&t.v.frozen>t.g.t,name)})
more(8,1,3,1,stagger(3,2));grows(8,1,3,2,.4/.6,taken(3,.5))
const ten=t=>lost(t.v,()=>{for(let k=0;k<10;k++)swing(t);t.run(.3)});more(8,1,4,1,ten);more(8,1,4,2,t=>{ten(t);return (t.v.cold?.n||0)+.001})
// 龙小月
const quiet=t=>{t.p.companionAt=1e9;for(const q of [...t.g.pets])t.g.removePet(q);return t}
grows(13,0,0,1,1.2,t=>deal(0,2)(quiet(t)).valueOf());more(13,0,0,2,t=>{t.cast(0);t.run(.5);return (t.v.butterflyMarks.get(t.p.id)||0)-t.g.t})
more(13,0,1,1,dazed(1,.3));grows(13,0,1,2,35/20,stagger(1,.3))
grows(13,0,2,1,1.5,shield(2,.2));more(13,0,2,2,state(2,'song',.1,mate),1)
more(13,0,3,1,t=>deal(3,6.5)(quiet(t)));more(13,0,3,2,slow(3,.5))
check(13,0,4,1,(make,name)=>{const n=k=>{const t=make(k);t.run(4);return t.g.pets.filter(q=>q.owner===t.p).length};assert.deepEqual([n(1),n(0)],[4,3],name)})
more(13,0,4,2,t=>{t.low(t.p,.5);t.v.aggro=t.p.id;return gain(t.p,()=>t.run(6))+.001})
more(13,1,0,1,heals(0,.5,t=>t.friends[2],.35),3);more(13,1,0,2,heals(0,.5,mate),1)
more(13,1,1,1,heals(1,.3,mate),1);more(13,1,1,2,dazed(1,.3))
more(13,1,2,1,t=>{t.low(mate2(t),.3);t.cast(2,mate(t));t.run(.2);return mate2(t).shield+.001},2);grows(13,1,2,2,130/90,shield(2,.2))
more(13,1,3,1,heals(3,6.5,mate,.2),1);more(13,1,3,2,shield(3,.2,mate),1)
more(13,1,4,1,t=>{for(const q of t.friends)t.low(q,.3);return gain(mate2(t),()=>t.run(4))+.001},2)
grows(13,1,4,2,1.25,t=>{t.low(mate(t),.2);return gain(mate(t),()=>t.g.heal(t.p,mate(t),10))},1)
// 柳行歌
more(7,0,0,1,deal(0,1));more(7,0,0,2,heals(0,.3,mate),1)
check(7,0,1,1,(make,name)=>{const t=make();t.cast(1);assert.equal(t.p.state.beat,.82,name)});more(7,0,1,2,state(1,'song',.1))
more(7,0,2,1,dazed(2,.2));more(7,0,2,2,shield(2,.2,mate),1)
grows(7,0,3,1,1.5,state(3,'chorus',0));less(7,0,3,2,t=>{t.p.cool[t.p.book[0]]=t.g.t+8;t.cast(3);return t.p.cool[t.p.book[0]]-t.g.t})
grows(7,0,4,1,1.09/1.06,t=>lost(t.v,()=>t.g.hit(mate(t),t.v,1)),1);grows(7,0,4,2,.94,t=>harm(t,mate(t)),1)
more(7,1,0,1,deal(0,1.4));more(7,1,0,2,stagger(0))
check(7,1,1,1,(make,name)=>{const t=make();t.cast(1);assert.ok(t.p.state.march>t.g.t+6&&t.p.state.beat===.85,name)});grows(7,1,1,2,10/7,state(1,'solo',0))
more(7,1,2,1,deal(2,.2));more(7,1,2,2,dazed(2,.2))
more(7,1,3,1,deal(3,1.5));grows(7,1,3,2,1.5,state(3,'chorus',0))
more(7,1,4,1,t=>{t.p.stack=2;return deal(0,.1)(t)});grows(7,1,4,2,1.08,t=>lost(t.v,()=>t.g.hit(t.p,t.v,1)))
// 苏音
more(10,0,0,1,t=>{Object.assign(mate(t),{x:376,y:452});t.low(mate(t),.3);return gain(mate(t),()=>{t.p.cool.pass=1e9;t.cast(0);t.run(.3)})},1)
more(10,0,0,2,t=>{Object.assign(mate(t),{x:376,y:452});t.low(mate(t),.3);return gain(mate(t),()=>{t.p.cool.pass=1e9;t.cast(0);t.run(1)})},1)
grows(10,0,1,1,1.4,t=>{t.cast(1,mate(t));return mate(t).shield},1);more(10,0,1,2,t=>{t.cast(1,mate(t));return t.p.shield+.001},1)
more(10,0,2,1,deal(2,5.5));more(10,0,2,2,deal(2,1,[5.7]))
more(10,0,3,1,heals(3,.3,mate,.2),1);more(10,0,3,2,state(3,'chorus',.1))
more(10,0,4,1,t=>{for(const q of t.friends)t.low(q,.3);t.p.cool.pass=0;t.p.engaged=1e9;const was=mate(t).hp+mate2(t).hp;t.run(.3);return mate(t).hp+mate2(t).hp-was},2)
less(10,0,4,2,t=>{t.g.heal(t.p,mate(t),1);return harm(t,mate(t))},1)
more(10,1,0,1,deal(0,1));more(10,1,0,2,t=>{const was=dst(t.p,t.v);t.cast(0);t.run(.5);return dst(t.p,t.v)})
grows(10,1,1,1,2.9/1.9,t=>{t.p.cool.pass=1e9;return deal(1,1.2)(t)});more(10,1,1,2,slow(1,1.2))
grows(10,1,2,1,1.2,t=>{t.p.cool.pass=1e9;return deal(2,3.5)(t)});less(10,1,2,2,pull(2,.4,4.5))
grows(10,1,3,1,5.8/4.2,t=>{t.p.cool.pass=1e9;return deal(3,.1)(t)});more(10,1,3,2,state(3,'chorus',.1))
const refrain=t=>{t.p.cool.pass=0;t.p.engaged=1e9;t.p.target=t.v.id;return lost(t.v,()=>t.run(.1))}
grows(10,1,4,1,1.9/1.1,refrain);more(10,1,4,2,t=>{t.low(t.p,.3);return gain(t.p,()=>refrain(t))+.001})

const seven=FORKED.filter(h=>h!==12&&(!only.length||only.includes(h)))
for(const h of seven)for(const s of [0,1])for(let i=0;i<5;i++)for(const n of [1,2])assert.ok(seen.has([h,s,i,n].join()),'nobody looked at '+[h,s,i,n])

// ---- what each is worth: on one foe, from the usual distance and, for those
// who stand far off, also close in, where their short moves reach -------------
const mean=(h,s,o)=>{const l=[1,2,3].map(seed=>bench(h,{style:s,lv:40,rank:4,up:6,sec:60,seed,...o}));return l.reduce((a,b)=>a+b.dps,0)/l.length}
for(const h of seven)for(const s of [0,1])for(const near of h===1||h===11?[0]:[0,2]){
 const base=mean(h,s,{near})
 for(let i=0;i<5;i++){
  const pair=FORKS[h+'.'+s][i],worth=[1,2].map(n=>{const fork=[0,0,0,0,0];fork[i]=n;return mean(h,s,{fork,near})/base})
  for(const [j,x] of worth.entries())assert.ok(x>.98&&x<1.115,h+'.'+s+' '+pair[j][0]+' '+x.toFixed(3))
  assert.ok(Math.abs(worth[0]-worth[1])<.1,h+'.'+s+' '+pair[0][0]+' / '+pair[1][0]+' '+worth)
 }
}
console.log('PASS forks-seven: '+seen.size+' choices do their work, none far ahead')
