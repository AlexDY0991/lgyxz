import assert from 'node:assert/strict'
import {Game} from '../src/game.js'
import {heroes,playable,seedRng,step} from '../src/core.js'
import {required,active,createProfile,legal,ownSkills} from '../src/loot.js'
import {handOf} from '../src/styles.js'
import {readProfile} from '../src/saves.js'

let pairs=0
for(const hero of playable)for(const style of heroes[hero-1].second?[0,1]:[0]){
 pairs++
 const w=new Game({rng:seedRng(17)}),d=createProfile(hero,false,'练习');d.styles[hero-1]=style;if(style)d.xp=required(10)
 const p=w.join(d),own=ownSkills(hero).map(k=>handOf(k,style)),sig=handOf(heroes[hero-1].mastery.id,style),held=sig==='H09X'||sig==='K12X',pair=[own[0],sig,'T01',own[3]]
 const gear=(op,ids=pair)=>w.send(p,{op:'gear',action:{op,ids}})
 assert(legal(p.data,hero,pair,true));assert(!legal(p.data,hero,pair))
 assert(!legal(p.data,hero,[own[0],own[1],'T01',own[3]],true))
 assert(!legal(p.data,hero,[own[0],sig,own[1],'T01'],true))
 gear('loan');assert(!p.loan)
 w.send(p,{op:'travel',zone:8})
 const g=p.scene
 assert.equal(g.z.id,8)
 const dummy=g.mobs.find(v=>v.dummy)
 Object.assign(p,step(dummy,1,46))
 const tick=n=>{while(n--)w.tick()}
 const cast=i=>w.send(p,{op:'cast',i,x:dummy.x,y:dummy.y,manual:true})
 gear('book');assert.deepEqual(active(p.data),own)
 gear('loan');assert.deepEqual(w.snapshot(p).me.book,pair)
 cast(2);assert(!p.cool.T01)
 if(sig==='K07X')p.stack=4 // it throws notes, so there must be some
 cast(1);tick(16)
 if(held){assert(!p.state.rewindUntil);cast(1);tick(8)}
 assert(p.cool[sig]>g.t,hero+' signature')
 const before=[p.x,p.y,p.hp,p.cool[own[3]],p.data.potions,p.data.xp]
 cast(2)
 assert.equal(p.cool[sig],g.t,hero+' reset')
 assert.deepEqual([p.x,p.y,p.hp,p.cool[own[3]],p.data.potions,p.data.xp],before)
 assert.equal(p.cool.T01,g.t+30)
 tick(8);if(sig==='K07X')p.stack=4;cast(1);tick(15)
 if(held){cast(1);tick(8)}
 const end=p.cool[sig]
 assert(end>g.t)
 cast(2);assert.equal(p.cool[sig],end)
 assert.deepEqual(active(readProfile(structuredClone(p.data))),own)
 gear('endLoan');assert.deepEqual(p.book,own)
 gear('loan');assert(p.loan)
 w.send(p,{op:'travel',zone:1})
 assert.equal(p.scene.z.id,1);assert(!p.loan);assert.deepEqual(p.book,own)
}
const w=new Game(),a=w.join(createProfile(1,false)),b=w.join(createProfile(4,false))
for(const q of [a,b])w.send(q,{op:'travel',zone:8})
const g=a.scene
w.send(a,{op:'gear',action:{op:'loan',ids:['H01Q','H01X','T01','H01R']}})
w.send(a,{op:'cast',i:1})
for(let i=0;i<95;i++)w.tick()
w.send(a,{op:'cast',i:2})
assert(a.cool.H01X>g.t&&!a.cool.T01)
w.duels.spar(a,b)
assert(!a.loan);assert.deepEqual(a.book,ownSkills(1))
console.log('PASS '+pairs+' signature pairs, charge/release timing, 3s window, no repeat, saves, port, duel isolation and exit')
