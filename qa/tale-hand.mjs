/** A simple hand that plays any story (src/episode.js) to its end. It sees what
 * a player sees, and where a story hides something on purpose it is told. */
import {dir,dst,step} from '../src/core.js'
import {closest,live} from '../src/combat.js'
export function hand(e,n){
 const p=e.actor,g=e.g
 if(e.lines){if(n%8===0)e.advance();return}
 if(p.dealt){if(n%20===0)e.send(p,{op:'mark',i:1});return}
 if(e.quiet||n%4)return
 if(e.hold){const w=e.goalNow;if(w&&!e.near(392,436,20)&&!p.route?.length)e.send(p,{op:'go',x:392,y:436});return}
 // A chapter with its own rules tells what a player would have understood.
 const tip=e.tip?.()
 if(tip&&!(e.danger()&&n%8===0)){if(tip.use){e.send(p,{op:'use',id:tip.use});return}if(!e.near(...tip.go,10)){if(!p.route?.length||n%16===0)e.send(p,{op:'go',x:tip.go[0],y:tip.go[1]});return}if(tip.stay)return}
 const v=closest(g.mobs,p,190,v=>live(v)&&!v.dummy),ask=e.hintNow?.at,go=(x,y)=>{if(!p.route?.length||n%32===0)e.send(p,{op:'go',x,y})}
 if(ask>=0&&ask<4&&!(p.cool[p.book[ask]]>g.t)&&n%12===0&&(!e.way||ask===1||e.near(e.way.x,e.way.y,44)))e.send(p,{op:'cast',i:ask,x:(v||p).x+20,y:(v||p).y})
 if(e.danger()&&n%8===0)return e.send(p,{op:'roll',...step(p,dir(v||p,p)+1.4,50)})
 // Somebody is waiting for the hero in a place: that comes before the fight.
 const far=e.way&&!e.near(e.way.x,e.way.y,24)
 if(far&&(e.meters.has('火种')||e.meters.has('营地')||!v||dst(p,v)>90))return go(e.way.x,e.way.y)
 if(e.way&&e.info?.id==='dawn'&&n%12===0&&!far)for(const i of [0,1,3])if(!(p.cool[p.book[i]]>g.t)){e.send(p,{op:'cast',i,x:e.way.x+40,y:e.way.y+40});break}
 if(e.info?.id==='luna'&&!v&&n%60===0)e.send(p,{op:'cast',i:1,x:p.x,y:p.y-30})
 if(v&&!(e.meters.has('歌声')&&n%240<150)){
  e.send(p,{op:'go',id:v.id,x:v.x,y:v.y})
  const i=[0,1,2,3].find(i=>!(p.cool[p.book[i]]>g.t));if(i!==undefined&&n%12===0&&dst(p,v)<80)e.send(p,{op:'cast',i,x:v.x,y:v.y})
  return
 }
 if(e.meters.has('歌声')){const a=e.time*.8;return go(430+130*Math.sin(a),300+70*Math.cos(a))}
 const spots=g.points.filter(b=>b.touch)
 if(spots.length){const b=spots[e.answer??0]||spots[0];if(e.hot!==false)e.send(p,{op:'use',id:b.id});return}
 if(e.goalNow?.x&&!p.route?.length)go(e.goalNow.x,e.goalNow.y)
}
/** Plays until the end; answers with what happened on the way. */
export function play(e,{limit=30*900,see}={}){
 const p=e.actor,out={told:[],goals:[],choices:[],fell:0,marks:0,asked:0};let down=false
 for(let n=0;n<limit&&!e.ending;n++){
  if(e.lines&&out.told.at(-1)!==e.lines[e.line])out.told.push(e.lines[e.line])
  if(p.dealt&&!out.choices.includes(p.dealt))out.choices.push(p.dealt)
  hand(e,n);see?.(e,n);e.tick();e.flush()
  if(e.goalNow&&out.goals.at(-1)!==e.goalNow.title)out.goals.push(e.goalNow.title)
  out.marks=Math.max(out.marks,Object.keys(p.marks?.have||{}).length)
  if(p.dead&&!down)out.fell++;down=p.dead
 }
 return out
}
