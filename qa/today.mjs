// 今日活动 lists what can be done today and leads there; maxing out a skill.
import assert from 'node:assert/strict'
import {Game} from '../src/game.js'
import {createProfile,gearAction,pointsLeft,guide,SKILL_CAP} from '../src/loot.js'
import {fieldBosses} from '../src/quests.js'
import {todayRows} from '../src/ui/today.js'
import {MAX_LEVEL} from '../src/loot.js'
const w=new Game({online:true}),d=createProfile(1,true);d.trial=false;d.name='看海';const p=w.join(d)
const page=(lv=0)=>({profile:p.data,frame:w.snapshot(p),app:{online:true,follow(id){this.went=id},track(){this.went='track'}},close(){},open(id){this.panel=id},refresh(){}})
// A beginner is sent back to the first steps.
let v=page(),rows=todayRows(v);assert.deepEqual(rows.map(q=>q.id),['guide']);rows[0].go();assert.equal(v.app.went,'track')
d.tasks.push(...guide.map(g=>g.id));d.xp=9e9;p.scene.updateLevel(p,1);p.scene.progress(p);w.tick()
v=page();rows=todayRows(v)
const ids=rows.map(q=>q.id);assert.ok(rows.length>=6&&rows.length<=10);for(const id of ['daily','bounty','guest','w','week'])assert.ok(ids.includes(id),id)
assert.ok(rows.every(q=>q.name&&q.state&&q.line&&(q.go||q.done||['guest','c'].includes(q.id))),'only 金色来客 has nowhere to go between its hours')
if(MAX_LEVEL<31)assert.ok(!ids.some(id=>['night','bells'].includes(id)),'nothing of what is not open yet')
// Going after a field boss: the goal names it, and lets go once it is down.
const boss=ids.find(id=>id.startsWith('f:'));assert.ok(boss)
rows.find(q=>q.id===boss).go();assert.equal(v.app.went,boss)
w.send(p,{op:'quest',id:boss});const b=fieldBosses.find(b=>b.id===boss.slice(2));w.returnHome(p,b.zone);w.tick()
let goal=w.snapshot(p).objective;assert.match(goal.title,new RegExp(b.name));assert.ok(goal.x>0)
const g=p.scene,foe=g.mobs.find(m=>m.group===b.id&&m.chief);Object.assign(p,{x:foe.x,y:foe.y});p.focus=boss;foe.tags?.set(p.id,g.t);foe.hp=1;p.invuln=g.t+99;g.hit(p,foe,9);w.tick()
assert.equal(p.focus,'','the hunt is over');w.send(p,{op:'quest',id:'f:nobody'});w.tick();w.snapshot(p);assert.equal(p.focus,'')
w.send(p,{op:'quest',id:'fly'});w.returnHome(p,8);w.tick();assert.equal(w.snapshot(p).objective.title,'飞行挑战')
// Done for today sinks to the end.
for(let i=0;i<60;i++)w.tick()
assert.ok(d.daily);d.daily.list.forEach(q=>{q.got=q.n});rows=todayRows(page());assert.equal(rows.at(-1).id,'daily');assert.ok(rows.at(-1).done)
// All points on one skill, never past its limit.
d.pts=[0,0,0,0];const left=pointsLeft(d);assert.ok(left>0,'points '+left);gearAction(d,{op:'skillUp',i:0,all:true});assert.equal(d.pts[0],Math.min(left,SKILL_CAP[0]));assert.equal(pointsLeft(d),left-d.pts[0])
if(pointsLeft(d)>0){gearAction(d,{op:'skillUp',i:1});assert.equal(d.pts[1],1)}
console.log('PASS today: rows, ways there, done last, max out a skill')
