/** 剧情关卡: the first chapter, played to its end by a simple hand with every
 * hero. The player's own character is never touched, nobody can lose, and the
 * lamps, the bell and the choice of a 钟印 come in their order. */
import assert from 'node:assert/strict'
import {Episode,speaker} from '../src/episode.js'
import {tales} from '../src/tales/index.js'
import {playable,heroes,dir,dst,step} from '../src/core.js'
import {closest,live} from '../src/combat.js'

/** Plays until `stop`; answers with what happened on the way. */
function play(e,{idle=false,limit=30*900}={}){
 const p=e.actor,told=[],goals=[],choices=[];let fell=0,down=false,marks=0
 for(let n=0;n<limit&&!e.ending;n++){
  const g=e.g
  if(e.lines){
   const l=e.lines[e.line];if(told.at(-1)!==l)told.push(l)
   // Nothing can be done, and nothing is done to the hero, while people talk.
   const hp=p.hp;e.send(p,{op:'cast',i:0,x:p.x,y:p.y});assert.ok(!(p.cool[p.book[0]]>g.t+90))
   if(n%8===0)e.advance()
   assert.ok(p.hp>=hp||!e.lines)
  }else if(p.dealt){if(!choices.includes(p.dealt))choices.push(p.dealt);if(!e.quietPick&&n%20===0)e.send(p,{op:'mark',i:1})}
  else if(!e.quiet&&!idle&&n%4===0){
   const v=closest(g.mobs,p,170,live)
   if(e.danger()&&n%8===0)e.send(p,{op:'roll',...step(p,dir(v||p,p)+1.4,50)})
   else if(v){
    e.send(p,{op:'go',id:v.id,x:v.x,y:v.y})
    const i=[0,1,2,3].find(i=>!(p.cool[p.book[i]]>g.t));if(i!==undefined&&n%12===0&&dst(p,v)<80)e.send(p,{op:'cast',i,x:v.x,y:v.y})
   }else if(g.points.some(b=>b.touch))e.send(p,{op:'use',id:'ring'})
   else if(e.goalNow?.x&&!p.route?.length)e.send(p,{op:'go',x:e.goalNow.x,y:e.goalNow.y})
  }
  e.tick();e.flush()
  if(e.goalNow&&goals.at(-1)!==e.goalNow.title)goals.push(e.goalNow.title)
  marks=Math.max(marks,Object.keys(p.marks?.have||{}).length)
  if(p.dead&&!down)fell++;down=p.dead
  assert.ok(e.actor===p&&p.scene===e.g&&Number.isFinite(p.x+p.y+p.hp))
 }
 return {told,goals,choices,fell,marks}
}

for(const h of playable){
 const e=new Episode('opening',h,{name:'Rowan'}),r=play(e)
 assert.ok(e.ending,heroes[h-1].name+' 走不到结尾：'+r.goals.at(-1)+' '+Math.round(e.time)+' 秒')
 assert.ok(e.time<260,'比预计长：'+e.time);assert.ok(e.time>70)
 assert.equal(e.lit,12);assert.equal(r.fell,0,heroes[h-1].name)
 assert.ok(r.choices.length>=1);assert.equal(r.marks,1)
 // Everybody who speaks has a name, a picture and a colour; the hero speaks too.
 // What is only seen (note) is no voice and has none of the three but the colour.
 for(const l of r.told){if(l.who==='note'){assert.ok(l.text&&speaker('note').c);continue}const s=speaker(l.who);assert.ok(s.name&&(s.bust||s.face||s.figure)&&s.c&&l.text)}
 assert.ok(r.told.filter(l=>l.who===h).length>=2,heroes[h-1].name+' 几乎没有台词')
 // Nobody meets their own double.
 const cast=[...e.crew.map(q=>q.hero),...e.extras.map(b=>({npcdrake:1,npccamellia:11,npcluna:13})[b.art])]
 assert.ok(!cast.includes(h),heroes[h-1].name+' 遇见了自己')
 console.log(heroes[h-1].name,Math.round(e.time)+' 秒',r.told.length+' 句')
}
// Each hero has lines of their own at the gate and under the bell.
const say=h=>play(new Episode('opening',h)).told.filter(l=>l.who===h).map(l=>l.text)
const all=playable.filter(h=>!heroes[h-1].later&&![3,4,2].includes(h)).map(h=>say(h).join())
assert.equal(new Set(all).size,all.length)

// Somebody who puts the phone down is not beaten while they are away.
{
 const e=new Episode('opening',10);play(e,{idle:true,limit:30*70})
 assert.ok(!e.ending&&!e.actor.dead)
}
// The places of the story can be stood on.
{
 const e=new Episode('opening',11),seen=new Set()
 for(let n=0;n<30*400&&!e.ending;n++){
  if(e.lines)e.advance();else if(e.actor.dealt)e.send(e.actor,{op:'mark',i:0})
  else if(!e.quiet){for(const v of e.g.mobs)if(live(v))e.g.kill(v,e.actor);if(e.goalNow?.x)Object.assign(e.actor,{x:e.goalNow.x,y:e.goalNow.y})}
  e.tick();e.flush()
  for(const v of e.g.mobs)if(!v.dead&&!seen.has(v.id)){seen.add(v.id);assert.ok(e.g.grid.open(v.x,v.y),v.kind+' 站在墙里 '+v.x+','+v.y)}
 }
 assert.ok(e.ending);assert.ok(seen.size>=20)
}
console.log('PASS 剧情关卡',Object.keys(tales).join())
