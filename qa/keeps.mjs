/** 故事的奖励: a chapter pays once and only when it is open; its keepsake can
 * be carried, survives a save, and really calls its bell to the first deal. */
import {strict as assert} from 'node:assert'
import {Game,frameDt} from '../src/game.js'
import {geared} from './runs.mjs'
import {seedRng,LEVEL_CAP} from '../src/core.js'
import {slowness,createProfile,level,required,guideStep} from '../src/loot.js'
import {readProfile} from '../src/saves.js'
import {arrive,TALES,KEEPS,taleOf,told,shut,waiting,keepsOf,keepOf} from '../src/tales/list.js'
import {talePay} from '../src/quests.js'
import {BELLS,dealMarks,blankMarks} from '../src/marks.js'

const hero=(lv,h=12)=>{const d=createProfile(h,false,'Rowan');d.xp=required(lv);d.card=9e15;return d}
const world=(d,seed=3)=>{const w=new Game({rng:seedRng(seed),online:true});return [w,w.join(d)]}
{// The list opens step by step.
 const d=hero(1);assert.deepEqual(waiting(d,1).map(t=>t.id),['opening']);assert.equal(shut(d,taleOf('bells'),4),'5 级开放')
 assert.equal(shut(d,taleOf('bells'),9),'先看完第一章');d.tasks.push('tale.opening');assert.equal(shut(d,taleOf('bells'),9),'');assert.equal(shut(d,taleOf('eighth'),20),'先看完第二章')
 assert.equal(shut(hero(20),taleOf('drake'),20),'','a hero chapter only asks for its level')
 for(const k of Object.values(KEEPS))assert(k.name&&k.line&&(!k.bell||BELLS[k.bell]))
 assert.deepEqual(Object.values(KEEPS).map(k=>k.bell).filter(Boolean).sort(),Object.keys(BELLS).sort(),'one keepsake for each bell')
 assert.equal(new Set(Object.values(KEEPS).map(k=>k.art)).size,9)
}
{// Paid once, and only when it is open.
 const [w,p]=world(hero(6)),d=p.data,sum=()=>[d.xp,d.gold,d.bless,d.stone].join(),was=sum()
 for(const id of ['bells','drake','nothing',null,7,'__proto__'])w.send(p,{op:'tale',id});assert.equal(sum(),was);assert(!d.keep)
 const pay=talePay(taleOf('opening')),before={xp:d.xp,gold:d.gold,bless:d.bless,stone:d.stone}
 w.send(p,{op:'tale',id:'opening'})
 for(const k of ['xp','gold','bless','stone'])assert.equal(d[k]-before[k],pay[k],k)
 assert(told(d,'opening')&&d.keep==='flint'&&keepOf(d)==='flint')
 const once=sum();w.send(p,{op:'tale',id:'opening'});assert.equal(sum(),once,'a second time pays nothing')
 const n=d.bag.length+d.serial;w.send(p,{op:'tale',id:'bells'});assert(told(d,'bells')&&d.bag.length+d.serial>n,'a later main chapter also gives a piece of gear')
 // The first chapter is worth a level; the others help, they do not carry:
 // from level 20 on a level asks for more than the story gives.
 for(const t of TALES)if(t.lv<LEVEL_CAP)assert.equal(level({xp:required(t.lv)+talePay(t).xp}),t.lv+(t.lv===1||t.part>5&&slowness(t.lv)===1?1:0),t.id)
}
{// From chapter one into the world: the port, 阿芯, 小月's chapter, then the bells.
 const run=(w,s)=>{for(let i=0;i<s/frameDt;i++){w.tick();w.flush()}},fresh=skip=>{const d=createProfile(12,false,'Rowan');if(!skip)arrive(d,'opening');const w=new Game({rng:seedRng(3),online:true}),p=w.join(d);w.send(p,{op:'tale',id:'opening',skip});return [w,p,d]}
 const [w,p,d]=fresh();assert.equal(p.scene.z.id,8,'starts beside 阿芯');assert(p.scene.visiblePoints(p).some(b=>b.id==='wick'))
 assert.equal(guideStep(d).id,'g4','what chapter one taught is not asked again');for(const k of ['buys','equips','ups']){d.counts[k]=1;run(w,1)}
 assert.equal(guideStep(d).id,'g7');assert.equal(level(d),3,'just enough for 小月');assert.equal(p.scene.goal(p).id,'wick')
 p.mail.length=0;p.scene.inspect(p,p.scene.point('wick'));assert(p.mail.some(m=>m.kind==='tale'&&m.id==='luna'))
 w.send(p,{op:'tale',id:'luna'});run(w,1);assert.equal(guideStep(d),undefined);assert.equal(p.scene.goal(p).zone,1,'on to the field, no grinding first')
 d.xp=required(5);assert.equal(p.scene.goal(p).tale,'bells','the next chapter is the goal as soon as it opens')
 w.send(p,{op:'tale',id:'bells',skip:true});assert(!p.scene.goal(p).tale&&!told(d,'bells')&&waiting(d,5).some(t=>t.id==='bells'),'skipped: not asked again, still there to play')
 assert(readProfile(JSON.parse(JSON.stringify(d))).tasks.includes('pass.bells'));d.tasks.push('tale.morning');assert(!p.scene.visiblePoints(p).some(b=>b.id==='wick'),'nobody remembers him')
 // Whoever skips chapter one learns the same things in the field.
 const [,q,u]=fresh(true);assert.equal(q.scene.z.id,1);assert.equal(u.xp,0);assert.equal(guideStep(u).id,'g1');assert.equal(q.scene.goal(q).tale,undefined)
}
{// Carried by choice, and only what was earned.
 const [w,p]=world(hero(9)),d=p.data;for(const id of ['opening','luna','dawn'])w.send(p,{op:'tale',id})
 assert.deepEqual(keepsOf(d),['flint','moon','dawn']);assert.equal(d.keep,'flint')
 w.send(p,{op:'keep',id:'dawn'});assert.equal(d.keep,'dawn');for(const id of ['dragon','x',5,{}])w.send(p,{op:'keep',id});assert.equal(d.keep,'dawn')
 const saved=readProfile(JSON.parse(JSON.stringify(d)));assert.equal(saved.keep,'dawn');assert(told(saved,'luna'))
 const forged=readProfile({...JSON.parse(JSON.stringify(d)),keep:'dragon'});assert.equal(forged.keep,undefined,'a keepsake never earned is not carried')
 w.send(p,{op:'keep',id:''});assert.equal(d.keep,undefined);assert.equal(readProfile(JSON.parse(JSON.stringify(d))).keep,undefined)
}
{// The bell of a keepsake is in the first deal, and in no other.
 for(const bell of Object.keys(BELLS)){
  const rng=seedRng(9);let plain=0
  for(let i=0;i<60;i++){
   const c=dealMarks(blankMarks(),rng,0,bell);assert.equal(new Set(c.map(q=>q.id)).size,3);assert(c.some(q=>q.id.startsWith(bell+'.')&&!q.id.endsWith('.soul')),bell)
   if(dealMarks(blankMarks(),rng,0).some(q=>q.id.startsWith(bell+'.')))plain++
  }
  assert(plain<50,'without it the bell is only luck: '+plain)
 }
 const go=keep=>{const d=geared(12,14,2,2);d.tasks.push('tale.opening','tale.blaze');if(keep)d.keep=keep;const [w,p]=world(d);w.send(p,{op:'travel',zone:20,training:'solo'});for(let i=0;i<2/frameDt;i++){w.tick();w.flush()}return p}
 assert(go('forge').dealt.some(c=>c.id.startsWith('forge.')));assert.equal(go('flint').marks.again,2);assert.equal(go('').marks.again,1)
}
console.log('PASS 信物',Object.keys(KEEPS).length+' 件，'+TALES.length+' 段故事的奖励')
