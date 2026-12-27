/** The UI supplies exactly the same actions on touch and keyboard. */
import assert from 'node:assert/strict'
import {FirstChime} from '../src/first-chime.js'
import {playable,frameDt} from '../src/core.js'
import {expose} from '../src/combat.js'
const until=(d,phase,max=8)=>{
 for(let n=0;n<max/frameDt&&d.phase!==phase;n++)d.advance(frameDt)
 assert.equal(d.phase,phase,'hero '+d.hero+' expected '+phase+', got '+d.phase)
}
const tick=(d,n)=>{for(let i=0;i<n;i++)d.advance(frameDt)}
for(const hero of playable){
 const d=new FirstChime(hero),{actor:p,friend:q}=d
 const intro=d.advance(0)
 assert(intro.events.some(e=>e.toll===13))
 d.command('Space');d.command('KeyF')
 tick(d,90);assert.equal(d.phase,'cast');assert.equal(d.damage,0)
 d.command('KeyQ')
 const wind=d.advance(.2)
 assert.equal(wind.me.pose,'wind');assert(!d.damage)
 d.command('KeyQ')
 const first=d.advance(.18)
 assert(d.focus.near.zoom>2)
 assert.deepEqual(first.events.filter(e=>e.opening).map(e=>e.opening),[d.voice])
 assert(d.voice[0].endsWith(String(hero))&&d.voice[2]>d.voice[1])
 assert(!d.advance(0).events.some(e=>e.opening))
 until(d,'hit');assert(d.damage>0)
 until(d,'dodge')
 assert(!d.focus.near);assert(Math.abs(d.remaining-3.8)<1e-6)
 assert(expose(p,d.mark));assert.equal(p.roll,2)
 d.command('Space');d.command('Space');tick(d,15)
 assert.equal(p.roll,1);assert(!expose(p,d.mark))
 until(d,'rescue');assert(q.dead)
 const due=d.mark.end
 d.command('KeyF');d.command('KeyF')
 assert.equal(d.mark.end,due+3)
 tick(d,35);assert(q.dead&&p.hold?.rescue===q.id)
 assert(d.focus.near&&d.focus.near.zoom>1)
 until(d,'done');assert(q.usedRevive&&!q.dead&&d.borrowed)
 d.advance(1);assert(!d.focus.near)
 assert(!d.mark&&!d.scene.threats.length)
 assert(!d.actor.rewards&&!d.friend.rewards&&!d.misses)
 d.reset()
 assert.equal(d.phase,'cast');assert.equal(d.damage,0)
 assert.notEqual(d.actor,p);assert.notEqual(d.friend,q);assert(!d.borrowed)
}
console.log('PASS all playable heroes, actual skill damage, red circle, roll, borrowed time, rescue and replay')
{
 const d=new FirstChime(11,false)
 d.command('KeyQ')
 const instant=d.advance(.1)
 assert(!d.focus.near&&d.phase!=='charge'&&instant.events.some(e=>e.opening))
 until(d,'retry')
 assert.equal(d.misses,1)
 d.command('Space');until(d,'dodge');assert.equal(d.actor.roll,2)
 d.command('Space');until(d,'rescue');tick(d,190)
 assert.equal(d.misses,2);assert(d.friend.dead)
 d.command('KeyF');until(d,'done')
 console.log('PASS missed dodge and rescue repeat locally, rush hero walks within rescue range')
}
{
 const d=new FirstChime(1),{actor:p,friend:q,world:w,scene:g}=d
 const notices=u=>w.snapshot(u).events.filter(e=>e.text==='闪避成功')
 p.invuln=g.t+1;g.hurt(p,q,.1);assert.equal(notices(p).length,0)
 g.dodge(p,q)
 g.hurt(p,q,.1,{dot:true});assert.equal(notices(p).length,0)
 g.hurt(p,q,.1);g.hurt(p,q,.1)
 assert.equal(notices(p).length,1);assert.equal(notices(q).length,0)
 tick(d,18);g.dodge(p,q);g.hurt(p,q,.1);assert.equal(notices(p).length,1)
 console.log('PASS dodge feedback, private, once per roll and no false positives on DoT or spawn protection')
}
