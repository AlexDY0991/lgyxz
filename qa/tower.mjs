/** 第八座钟楼 (M3, floors 44-47): the pendulum, the two levers, the song, and
 * what the eighth keeper does. Nothing on screen may say who he is. */
import {strict as assert} from 'node:assert'
import {readFileSync,existsSync} from 'node:fs'
import {Game,frameDt} from '../src/game.js'
import {seedRng,dst,dungeons,step,dir,playable} from '../src/core.js'
import {inside,expose} from '../src/combat.js'
import {zones,nav,closed,openDungeons,routes} from '../src/world.js'
import {answer} from '../src/moments.js'
import {annals} from '../src/annals.js'
import {geared} from './runs.mjs'

const floors=routes.M3
const world=(floor,heroes=[1,4,8])=>{
 const w=new Game({rng:seedRng(5),online:true,preview:true});w.preview=true
 const crew=heroes.map(h=>w.join(geared(h,20,3,5))),g=w.scene(floor,{id:'t'+floor,region:'M3',seats:heroes.length,start:0})
 for(const p of crew){p.scene?.leave(p);g.enter(p)}
 return [w,crew,g]
}
const run=(w,crew,sec,each)=>{for(let i=0;i<sec/frameDt;i++){if(each?.()===false)return;for(const p of crew)if(!p.dead)p.hp=p.mhp;w.tick()}}
const sweep=g=>{g.calm=true;for(const m of g.mobs)if(!m.boss){m.dead=true;m.gone=true}}
const said=(p,out)=>out.push(...p.mail.splice(0).map(m=>m.text||''))
const put=(p,b)=>{p.x=b.x;p.y=b.y;p.dash=null}
{// Closed: no gate, no tab. Every point and pack of the four floors is reachable.
 if(closed.has('M3'))assert(!openDungeons().some(i=>dungeons[i].id==='M3'))
 assert.equal(dungeons.findIndex(d=>d.id==='M3'),5,'old saves count wins by position')
 assert(zones[40].points.some(b=>b.kind==='gate'&&b.value===44))
 for(const id of floors){
  for(const k of ['land','map'])assert(existsSync(new URL('../public/'+k+id+'.webp',import.meta.url)))
  const z=zones[id],n=nav(id),from=n.nearest(...z.spawn)
  for(const b of [...z.points,...z.packs])assert(dst(n.nearest(b.x,b.y),b)<9&&n.path(from,n.nearest(b.x,b.y))?.length,z.name+' '+(b.name||b.id))
 }
 for(const [x,y] of zones[47].notches)assert(dst(nav(47).nearest(x,y),{x,y})<12,'a notch on the floor')
}
{// 44: the pendulum shows its line first, hits heroes and monsters, and stops when the floor is won.
 const [w,crew,g]=world(44),[p,q]=crew,[x,y,tx,ty]=g.z.swing,mid={x:(x+tx)/2,y:(y+ty)/2}
 g.calm=true
 for(const c of crew)put(c,{x:470,y:480});put(p,mid)
 let line=null,hurt=0;const m=g.mobs.find(v=>!v.chief),hp=m.hp
 for(const v of g.mobs)if(v!==m)v.x=v.home.x=800,v.y=v.home.y=300,v.stun=1e9
 for(let i=0;i<9/frameDt;i++){
  put(p,mid);m.x=mid.x+20;m.y=mid.y;m.aggro=0
  const now=g.threats.find(h=>h.swing);if(now&&!line){line=now;assert(now.end-g.t>2,'two seconds of warning')}
  if(p.hp<p.mhp)hurt=1
  w.tick()
 }
 assert(line&&hurt&&m.hp<hp&&!m.dead);assert.equal(q.hp,q.mhp,'off the line is safe')
}
{// 45: both levers within 20 seconds, then the winder, then the door.
 const [w,crew,g]=world(45),[p]=crew
 const pull=id=>{put(p,g.point(id));w.send(p,{op:'use',id});run(w,crew,1.4)}
 pull('leverE');assert(!g.gears,'guarded')
 sweep(g);pull('leverE');assert(g.gears);assert(g.goal(p).title.includes('另一根'))
 run(w,crew,20);assert(!g.gears&&!g.flags.leverE,'too slow: start again')
 pull('leverW');pull('leverE');assert(g.flags.leverE&&g.flags.leverW&&!g.ready())
 run(w,crew,3);const chief=g.mobs.find(m=>m.chief&&!m.dead);assert.equal(chief.name,'拧发条的人')
 g.kill(chief,p);sweep(g);assert(g.ready())
}
{// 46: three stones; its own singer needs no time at all.
 const time=hero=>{
  const [w,crew,g]=world(46,[hero,4,3]),[p]=crew;sweep(g);put(p,g.point('hymn1'));w.send(p,{op:'use',id:'hymn1'})
  let t=0;run(w,crew,4,()=>{if(g.flags.hymn1)return false;t+=frameDt});assert(g.flags.hymn1);return t
 }
 assert(time(8)<.6&&time(1)>1.5)
 const [w,crew,g]=world(46),[p]=crew;sweep(g)
 for(const id of ['hymn3','hymn1','hymn2']){assert(!g.mobs.some(m=>m.chief&&!m.dead));put(p,g.point(id));w.send(p,{op:'use',id});run(w,crew,2.4)}
 run(w,crew,3);const chief=g.mobs.find(m=>m.chief&&!m.dead);assert(chief&&!g.ready());g.kill(chief,p);sweep(g);assert(g.ready())
}
const fight=(heroes,hp=1)=>{
 const [w,crew,g]=world(47,heroes);sweep(g);for(const p of crew)put(p,{x:449,y:380})
 g.summon(crew[0]);const e=g.boss;run(w,crew,.1);g.cancel(e);e.pose='';e.mhp=1e9;e.hp=1e9*hp;e.stagger=0
 return [w,crew,g,e]
}
const quiet=(g,e)=>()=>{if(!e.cast)e.attackAt=g.t+99}
{// 走针: a standing hero is hit once a pass, a rolling one is not, and the hand warns before it moves.
 const [w,crew,g,e]=fight([1,4,8]),[p,q]=crew,home=g.z.dial
 for(const c of crew)put(c,{x:449,y:330});put(p,{x:600,y:300});g.hands(e)
 const h=g.threats.find(v=>v.hand);assert(h.hand.at-g.t>1.5);assert(Math.abs(h.hand.w)*40<55,'a walk keeps up')
 let hits=0,last=p.hp
 run(w,crew,10,()=>{quiet(g,e)();put(p,{x:600,y:300});if(p.hp<last)hits++;last=p.mhp;p.shield=0;p.hp=p.mhp;assert(!(q.hp<q.mhp),'walking behind it is safe');put(q,step({x:home[0],y:home[1]},h.a+Math.PI,40))})
 assert(hits>=1&&hits<=2,'one pass, '+hits)
 g.cancel(e);e.hp=2e8;g.hands(e);assert.equal(g.threats.filter(v=>v.hand).length,2)
 assert.equal(new Set(g.threats.filter(v=>v.hand).map(v=>Math.sign(v.hand.w))).size,2)
}
{// 数钟: the light is in reach, only the notch is safe, and it may move once.
 const [w,crew,g,e]=fight([1,4,8]),[p,q,r]=crew
 g.count(e);const mark=g.point('notch');assert(mark.mark>g.t);assert(g.visiblePoints(p).some(b=>b.id==='notch'))
 for(const c of crew)assert(dst(c,mark)<301)
 let low=1
 run(w,crew,e.cast.end-g.t+.1,()=>{quiet(g,e)();put(p,mark);put(q,mark);put(r,{x:449,y:330});low=Math.min(low,r.hp/r.mhp)})
 assert(low<.75||r.dead,'the thirteenth hurts: '+low);assert.equal(p.hp,p.mhp);assert(!g.visiblePoints(p).some(b=>b.id==='notch'))
 const [w2,c2,g2,e2]=fight([1,4,8],.5);g2.count(e2);const from={...g2.point('notch')};let moved=0
 run(w2,c2,e2.cast.end-g2.t+.1,()=>{quiet(g2,e2)();const n=g2.point('notch');if(n.mark&&dst(n,from)>5&&!moved)moved=e2.cast.end-g2.t;for(const c of c2)put(c,n)})
 assert(moved>4,'time to walk: '+moved);assert(c2.every(c=>c.hp===c.mhp));assert(e2.stagger>g2.t,'everybody stood: he falters')
}
{// 点名: the others free the hero; alone nobody is called; leaving or falling clears it.
 const [w,crew,g,e]=fight([1,4,8]),jar=()=>g.mobs.find(m=>m.jar&&!m.dead)
 assert(g.rollCall(e));run(w,crew,2,quiet(g,e));let j=jar(),p=crew.find(c=>c.id===j.jar);assert(p.stun>g.t&&p.jar===j.id)
 const other=crew.find(c=>c!==p);assert(g.botInput);g.kill(j,other);assert(!p.jar&&p.stun<=g.t&&!jar())
 e.called=0;assert(g.rollCall(e));run(w,crew,2,quiet(g,e));j=jar();p=crew.find(c=>c.id===j.jar);const all=p.hp;p.hp=p.mhp
 run(w,[],10.2,quiet(g,e));assert(!jar()&&!p.jar);assert(p.hp<p.mhp*.5||p.dead,'nobody came')
 const [w3,c3,g3,e3]=fight([1,4]);g3.rollCall(e3);run(w3,c3,2,quiet(g3,e3));g3.kill(e3,c3[0]);run(w3,c3,.2);assert(!g3.mobs.some(m=>m.jar&&!m.dead)&&c3.every(c=>!c.jar&&!(c.stun>g3.t)))
 const [,,g4,e4]=fight([1]);assert.equal(g4.rollCall(e4),false)
}
{// Below 30% he asks once; 温雪 answers if she is there. 陆弦 alone hears the last line.
 const [w,crew,g,e]=fight([2,8,1],.2),out=[]
 e.attackAt=0;g.bossTurn(e,crew[0],frameDt);assert(e.asked);run(w,crew,4,()=>{quiet(g,e)();said(crew[2],out)})
 assert(out.some(s=>s.includes('你敲不敲')));assert(out.some(s=>s.startsWith('温雪：')))
 g.kill(e,crew[0]);const a=[],b=[];run(w,crew,12,()=>{said(crew[0],a);said(crew[2],b)})
 assert(a.some(s=>s.includes('只有你听见了'))&&!b.some(s=>s.includes('只有你听见了')));assert(b.some(s=>s.includes('风大')))
}
{// He stays a stranger: no text of this place names 龙骁 (龙哥) as the keeper.
 assert.equal(new Set(playable.map(answer)).size,playable.length)
 const text=JSON.stringify([dungeons[5],floors.map(i=>zones[i])])+playable.map(answer)
 assert(!/未来|很多年以后|另一个龙[哥骁]|就是龙[哥骁]|老去的/.test(text))
}
console.log('Eighth tower: pendulum, levers, song, hands, thirteen strokes and roll call PASS')
