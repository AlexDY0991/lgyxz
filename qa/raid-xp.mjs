import assert from 'node:assert/strict'
import {lift} from './lift.mjs'
import {Game} from '../src/game.js'
import {dungeonIds,seedRng,LEVEL_CAP} from '../src/core.js'
import {createProfile,required,cap,killXp,brisk,purse,settle} from '../src/loot.js'
import {routes} from '../src/world.js'
import {readProfile} from '../src/saves.js'
if(process.argv.includes('lift'))lift(import.meta.url,30)

function run(id,lv,{story=false,training=false,start=required(lv)}={}){
 const w=new Game({online:true,rng:seedRng(22)}),data=createProfile(1,false,'测试')
 data.xp=start;data.card=9e15
 if(!story)data.quest=127
 const p=w.join(data),path=routes[id],i=dungeonIds.indexOf(id)
 w.begin([p],path[0],training)
 const s=p.scene,chief=s.mobs.find(e=>e.chief),group=s.z.packs.find(g=>!g.chief)
 const kill=e=>{p.x=e.x;p.y=e.y;p.scene.kill(e,p)}
 const clear=()=>s.mobs.filter(e=>!e.dead&&e.group===group.id).forEach(kill)
 const unit=story||training||lv===LEVEL_CAP?0:purse(lv)
 clear()
 assert.equal(data.xp-start,Math.min(cap-start,unit/2))
 const mid=data.xp
 s.spawnPack(group);clear()
 s.spawnPack({...group,id:group.id+'+'})
 for(const e of s.mobs.filter(e=>e.group.endsWith('+')))kill(e)
 s.addWave(p,['hound'])
 for(const e of s.mobs.filter(e=>e.group==='adds'))kill(e)
 w.disconnect(p);w.resume(p);s.resetBoss()
 assert.equal(data.xp,mid)
 kill(chief)
 assert.equal(data.xp-start,Math.min(cap-start,2.5*unit))
 const mob=data.xp-start
 // Jump past the other floors with the same run to isolate settlement.
 const last=w.scene(path.at(-1),s.run)
 s.leave(p);last.enter(p)
 const before=data.xp,gold=data.gold,dust=data.dust
 last.summon(p);kill(last.boss);last.victory()
 if(training){assert.equal(data.wins[i],0);assert.equal(data.xp,start);assert.equal(data.gold,gold);return}
 const r=p.rewards
 assert.equal(data.wins[i],1)
 assert.equal(r.mobXp,mob);assert.equal(r.xp,data.xp-before)
 assert.equal(r.gold,data.gold-gold);assert.equal(r.dust,data.dust-dust)
 assert.equal(data.xp-start,Math.min(cap-start,story?(i===0?6000:8000):25*unit))
 assert.equal(r.capped,data.xp===cap)
 assert.equal(readProfile(JSON.parse(JSON.stringify(data))).xp,data.xp)
 if(story){
  assert.equal(gold+r.gold,gold+(i?100:80))
  const xp=data.xp,g=settle(data,i,w.rng)
  assert.equal(g.xp,data.xp-xp);assert(g.xp<6000)
 }
 console.log(id,lv,story?'story':'normal','mob',mob,'clear',r.xp,'cap',r.capped)
}
// Half as much again between chapters three and four, nothing elsewhere.
for(let lv=1;lv<=40;lv++){const more=lv>10&&lv<16;assert.equal(brisk(lv),more?1.5:1);assert.equal(purse(lv)%2,0);assert.ok(Math.abs(purse(lv)-killXp(lv)*(more?1.5:1))<=1)}
for(const [id,lv] of [['S1',8],['S2',15],['M1',20],['M2',20]]){
 run(id,lv)
 if(id.startsWith('S'))run(id,lv,{story:true})
}
run('S1',LEVEL_CAP-1,{start:cap-9})
run('S2',LEVEL_CAP-1,{start:cap-7,story:true})
run('S1',8,{training:true})
run('S1',8,{start:required(9)-1})
console.log('PASS XP at cap',LEVEL_CAP)
