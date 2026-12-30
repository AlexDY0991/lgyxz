/** 差事 (src/jobs.js): every kind can begin at every place that may ask for
 * it, can be done, leaves nothing behind, and pays once; a lamp nobody guards
 * goes out and can be lit again; friends share; choices pay either way.
 * Run: node qa/jobs.mjs */
import assert from 'node:assert/strict'
import {Game} from '../src/game.js'
import {seedRng,dst} from '../src/core.js'
import {live} from '../src/combat.js'
import {required,guide,level} from '../src/loot.js'
import {readProfile} from '../src/saves.js'
import {bounties,huntSites,siteOf,goalText,rollDaily,readDaily,bountyPay,altPay} from '../src/quests.js'
import {TOLD,HOLD} from '../src/jobs.js'
import {wayView} from '../src/wayside.js'
import {geared} from './runs.mjs'

const kinds=['track','find','hold','escort']
const setup=(lv,goal,{seed=3,n=1,bounty}={})=>{
 const w=new Game({rng:seedRng(seed),online:true,marks:false,roads:true}),s=siteOf(goal.ref),team=[]
 for(let i=0;i<n;i++){
  const d=geared([12,1,10][i],Math.min(40,lv),3,6);d.trial=false;d.card=9e15;d.quest=127;d.name='试'+i
  d.tasks=guide.map(s=>s.id).concat(bounties.map(b=>b.id).filter(id=>id!==bounty))
  const p=w.join(d);w.detach(p);w.scene(s.zone).enter(p,s);p.data.daily=null;p.wayAt=p.jobAt=1e12;team.push(p)
 }
 const p=team[0],g=p.scene;for(const m of g.mobs)m.gone=true;g.mobs=[];g.surgeAt=1e12
 w.tick()
 const give=p=>{if(!bounty)p.data.daily={day:p.data.daily.day,lv,list:[{...goal,got:0},{k:'elite',n:9,got:0},{k:'elite',n:9,got:0}],all:false}}
 for(const q of team){w.tick();for(let i=0;i<20&&!q.data.daily;i++)w.tick();give(q)}
 for(const q of team)q.jobAt=0 // what the day itself drew must not begin first
 const go=(o,q=p)=>{const c=g.grid.nearest(o.x,o.y);q.x=c.x;q.y=c.y;q.route=null}
 const run=(sec,each)=>{for(let i=0;i<sec*30;i++){for(const q of team)q.lastAction=w.time;if(each?.(i)===true)return true;w.tick()}return false}
 return {w,g,p,team,go,run,way:()=>g.ways.find(w=>w.job)}
}
/** Plays it to the end: foes fall, feet go where the errand asks. */
function play(s,pick=0){
 const {g,p,go,run,way}=s;assert.ok(run(12,()=>!!way()),'begins at its place')
 const id=way().id;let asked=false
 const over=run(150,i=>{
  const w=way();if(!w||w.id!==id)return true
  const v=wayView(g,p);assert.ok(v.todo&&v.job)
  p.hp=p.mhp;for(const m of g.mobs)if(live(m)&&m.group===w.id&&i%20===0)g.kill(m,p)
  if(w.ask){asked=true;const b=g.points.find(b=>b.id===w.id+'pick'+pick);go(b);g.interact(p,b.id);return}
  if(p.hold)return
  if(w.kind==='track')go(w.foe?w:w.steps[w.i])
  else if(w.kind==='escort'){if(i%10===0)go(w)}
  else{const b=g.points.find(b=>b.way===w.id);if(b){go(b);g.interact(p,b.id)}else go(w)}
 })
 assert.ok(over,'ends');run(1.5)
 assert.ok(!g.points.some(b=>b.way===id)&&!g.mobs.some(m=>live(m)&&m.group===id),'nothing left behind')
 return asked
}
// Every place a commission may send somebody to, in all four ways.
let many=0
const part=process.argv[2]?.split('/').map(Number)||[0,1]
for(const [i,site] of huntSites.entries())if(i%part[1]===part[0])for(const job of kinds){
 const goal={k:'job',job,ref:site.id,n:job==='find'?4:1},lv=Math.max(6,site.lv),s=setup(lv,goal),d=s.p.data
 assert.ok(goalText(goal).every(Boolean));const gold=d.gold
 try{play(s)}catch(e){e.message=site.id+' '+job+': '+e.message;throw e}
 assert.equal(d.daily.list[0].got,goal.n,site.id+' '+job);assert.ok(d.gold>gold);many++
}
// Each bounty that is an errand, with both of its answers.
for(const b of bounties)if(b.goal.k==='job'&&part[0]===0)for(const pick of TOLD[b.id].pick?[0,1]:[0]){
 const s=setup(b.lv,b.goal,{bounty:b.id}),d=s.p.data,bag=d.bag.length,bless=d.bless,asked=play(s,pick)
 assert.equal(asked,!!TOLD[b.id].pick);assert.ok(d.tasks.includes(b.id),b.id);assert.equal(d.bounty,0)
 const pay=asked?altPay(bountyPay(b),pick):bountyPay(b)
 assert.equal(d.bag.length-bag,pay.rank?1:0,b.id);assert.equal(d.bless-bless,pay.bless||0,b.id)
}
if(part[0]===0){
 // A lamp left alone goes out, says so, and may be lit again.
 for(const job of ['hold','escort']){
  const s=setup(12,{k:'job',job,ref:'mine',n:1}),{g,p,run,go,way}=s;assert.ok(run(12,()=>!!way()))
  const w=way();if(job==='hold'){go(w);g.interact(p,w.id+'lamp');run(1);assert.ok(w.lit)}
  else{p.invuln=1e9;p.attackAt=1e9;const x=w.x;go({x:w.x+240,y:w.y});run(2);assert.equal(w.x,x,'a lamp waits for whoever walks with it');w.hp=.01;const e=g.spawn('moss',w,w.id);e.stun=0;e.x=w.x;e.y=w.y;run(3)}
  if(job==='hold'){go({x:w.x+280,y:w.y});p.invuln=1e9;p.attackAt=1e9;assert.ok(run(40,()=>!g.ways.includes(w)))}
  assert.ok(!g.ways.includes(w));assert.equal(p.data.daily.list[0].got,0);go(siteOf('mine'));assert.ok(run(20,()=>!!way()),'again')
 }
 // Two with the same errand do it once, together.
 {
  const s=setup(12,{k:'job',job:'find',ref:'mine',n:4},{n:2}),{g,team}=s;s.run(12,()=>!!s.way());s.run(5)
  assert.equal(g.ways.filter(w=>w.job).length,1);team[1].invuln=1e9;const [a,b]=team
  s.run(60,()=>{const w=s.way();if(!w)return true;s.go(w);s.go(w,b);for(const m of g.mobs)if(live(m)&&m.group===w.id)g.kill(m,a);const q=g.points.find(q=>q.way===w.id);if(q&&!a.hold){s.go(q);s.go(q,b);g.interact(a,q.id)}})
  for(const p of team)assert.equal(p.data.daily.list[0].got,4)
 }
 // Leaving for another map ends it; saves keep what was counted.
 {
  const s=setup(12,{k:'job',job:'find',ref:'mine',n:4}),{g,p,run,way,w}=s;run(12,()=>!!way());const b=g.points.find(b=>b.way);s.go(b);g.interact(p,b.id);run(2)
  assert.equal(p.data.daily.list[0].got,1);assert.deepEqual(readProfile(JSON.parse(JSON.stringify(p.data))).daily,p.data.daily)
  w.returnHome(p);run(1);assert.ok(!g.ways.length&&!g.points.some(b=>b.way))
 }
 for(const bad of [{k:'job',ref:'mine',n:1,got:0},{k:'job',job:'x',ref:'mine',n:1,got:0},{k:'job',job:'hold',ref:'zz',n:1,got:0}])assert.equal(readDaily({day:20800,lv:9,list:[bad,bad,bad]}),null)
 let errands=0;for(let day=0;day<600;day++)errands+=rollDaily(20800+day,'甲',20).list[0].k==='job';assert.ok(errands>300&&errands<560)
 assert.equal(HOLD,60)
}
console.log('PASS errands: '+many+' place and kind pairs, every bounty errand and answer, failure, company, saves')
