// A fallen hero is told who did it, with what, and how to get up.
import assert from 'node:assert/strict'
import {Game} from '../src/game.js'
import {createProfile} from '../src/loot.js'
const make=(zone,opts={})=>{const w=new Game({preview:true,...opts}),d=createProfile(1);d.trial=false;d.name='看海';const p=w.join(d);if(zone)w.travel(p,zone,true,opts.bots);return {w,p,g:p.scene,see:()=>w.snapshot(p).units.find(u=>u.id===p.id).fell}}
// Out in the wild: a named blow, and back to the entrance.
{
 const {w,p,see}=make();w.returnHome(p,1);const g=p.scene,e=g.mobs[0]
 assert.equal(see(),undefined,'nothing while standing')
 e.lv=p.stat.lv+6;e.swing={name:'飞扑 · 可打断',at:g.t};p.hp=1;p.invuln=0;g.hurt(p,e,5)
 assert.ok(p.dead);let f=see();assert.equal(f.by,e.name);assert.equal(f.how,'飞扑');assert.equal(f.lv,e.lv);assert.match(f.tip,/比你高 6 级/);assert.equal(f.can,true);assert.match(f.text,/入口/)
 w.send(p,{op:'use'});w.tick();assert.equal(p.dead,false);assert.equal(see(),undefined)
 // A blow without a name long after the last named one.
 e.lv=p.stat.lv;e.swing.at=g.t-9;p.hp=1;p.invuln=0;g.hurt(p,e,5);f=see();assert.equal(f.how,'');assert.match(f.tip,/血药/)
}
// Alone in a dungeon: once per floor on the spot, then the whole fight again.
{
 const {w,p,see}=make(20);const g=p.scene;assert.ok(g.z.dungeon&&!g.z.party)
 const e=g.mobs[0];p.hp=1;p.invuln=0;g.hurt(p,e,9);assert.equal(see().can,true);w.send(p,{op:'use'});w.tick();assert.equal(p.dead,false)
 p.hp=1;p.invuln=0;g.hurt(p,e,9);assert.ok(p.dead);assert.ok(!see().can);assert.match(see().text,/检查点/)
}
// In a raid: a friend, or eight seconds between bosses. In a boss fight the tip is the fight's own.
{
 const w=new Game({preview:true}),d=createProfile(1);d.trial=false;d.xp=9e9;const p=w.join(d);w.travel(p,24,true,3);const g=p.scene;assert.ok(g.z.party,'a raid')
 const see=()=>w.snapshot(p).units.find(u=>u.id===p.id).fell,e=g.mobs[0]
 p.hp=1;p.invuln=0;g.hurt(p,e,9);assert.ok(p.dead);assert.ok(!see().can);assert.match(see().text,/8 秒/)
 p.down=g.t-9;assert.equal(see().can,true)
 p.dead=false;p.hp=1;p.invuln=0;g.bossActive=true;g.boss={...e,boss:true,name:'守钟巨像'};g.advice='让潮线穿过自己的钟';g.hurt(p,null,9)
 assert.equal(see().by,'守钟巨像');assert.equal(see().tip,'让潮线穿过自己的钟');assert.ok(!see().can);assert.match(see().text,/队友/)
}
console.log('PASS fallen: who, how, what to do, how to get up')
