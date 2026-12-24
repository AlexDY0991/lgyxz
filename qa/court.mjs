/** 七人庭 (M4, floors 48-51): the pushed stone, the three round stones, the
 * order of the stars, and what 判钟人 does. No text may say who the eighth is. */
import {strict as assert} from 'node:assert'
import {readFileSync,existsSync} from 'node:fs'
import {Game,frameDt} from '../src/game.js'
import {seedRng,dst,dungeons,step,playable,crewMax} from '../src/core.js'
import {inside,expose} from '../src/combat.js'
import {zones,nav,closed,openDungeons,routes} from '../src/world.js'
import {vow} from '../src/moments.js'
import {SET_SLOT,SET_CHANCE} from '../src/gear.js'
import {weigh,verdict,bells,bear,stand} from '../src/court.js'
import {geared} from './runs.mjs'

const floors=routes.M4
const world=(floor,heroes=[1,4,8])=>{
 const w=new Game({rng:seedRng(5),online:true,preview:true});w.preview=true
 const crew=heroes.map(h=>w.join(geared(h,20,3,5))),g=w.scene(floor,{id:'t'+floor,region:'M4',seats:heroes.length,start:0})
 for(const p of crew){p.scene?.leave(p);g.enter(p)}
 return [w,crew,g]
}
const run=(w,crew,sec,each)=>{for(let i=0;i<sec/frameDt;i++){if(each?.()===false)return;for(const p of crew)if(!p.dead)p.hp=p.mhp;w.tick()}}
const sweep=g=>{g.calm=true;for(const m of g.mobs)if(!m.boss){m.dead=true;m.gone=true}}
const put=(p,b)=>{p.x=b.x;p.y=b.y;p.dash=null;p.route=null}
const press=(w,crew,g,p,id,sec=1)=>{put(p,g.point(id));w.send(p,{op:'use',id});run(w,crew,sec)}
const said=(p,out)=>out.push(...p.mail.splice(0).map(m=>m.text||''))
{// Closed: no gate, no tab. Every point, pack and mark of the four floors is reachable.
 if(closed.has('M4'))assert(!openDungeons().some(i=>dungeons[i].id==='M4'))
 const at=dungeons.findIndex(d=>d.id==='M4');assert.equal(at,6,'old saves count wins by position')
 assert.equal(SET_SLOT.length,dungeons.length);assert.equal(SET_CHANCE.length,dungeons.length);assert.equal(crewMax('M4'),7)
 assert(zones[40].points.some(b=>b.kind==='gate'&&b.value===48))
 for(const id of floors){
  for(const k of ['land','map'])assert(existsSync(new URL('../public/'+k+id+'.webp',import.meta.url)))
  const z=zones[id],n=nav(id),from=n.nearest(...z.spawn),xy=list=>(list||[]).map(([x,y])=>({name:'mark',x,y}))
  for(const b of [...z.points,...z.packs,...xy(z.track),...xy(z.pans)])assert(dst(n.nearest(b.x,b.y),b)<9&&n.path(from,n.nearest(b.x,b.y))?.length,z.name+' '+(b.name||b.id))
 }
}
{// 48: it moves only with somebody beside it and no foe near, faster with more, and slides back when left.
 const climb=n=>{const [w,crew,g]=world(48);sweep(g);const b=g.point('stele');run(w,crew,3,()=>{crew.forEach((p,j)=>put(p,j<n?b:{x:186,y:574}))});return [w,crew,g,g.push.at]}
 const [,,,one]=climb(1),[w,crew,g,three]=climb(3);assert(one>30&&three>one*1.3,one+' '+three)
 const b=g.point('stele'),[p]=crew
 for(const c of crew)put(c,{x:186,y:574})
 const was=g.push.at;run(w,crew,5);assert.equal(g.push.at,was,'five seconds of grace');run(w,crew,4);assert(g.push.at<was&&g.push.at>0)
 const m=g.spawn('juror',step(b,1,20),'adds');m.stun=1e9;run(w,crew,1,()=>{put(p,b);m.x=b.x+14;m.y=b.y});const held=g.push.at;run(w,crew,1,()=>{put(p,b);m.x=b.x+14;m.y=b.y});assert.equal(g.push.at,held,'a foe beside it stops it');assert(g.goal(p).hint.includes('挡住'));sweep(g)
 let t=0;run(w,crew,60,()=>{for(const c of crew)put(c,b);t+=frameDt;if(g.mobs.some(v=>v.group==='ambush'))return false})
 assert(g.push.next===2,'the ambush waits half way');const stop=g.push.at
 run(w,crew,2,()=>{for(const c of crew)put(c,{x:186,y:574})});assert.equal(g.push.at,stop);sweep(g)
 run(w,crew,20);assert.equal(g.push.at,stop,'it never slides past the halt')
 run(w,crew,60,()=>{for(const c of crew)put(c,b);t+=frameDt;if(g.flags.stele)return false})
 assert(g.flags.stele&&!g.ready());assert(t>12&&t<60,'pushing alone takes '+t);run(w,crew,3.2)
 const chief=g.mobs.find(v=>v.chief&&!v.dead);assert.equal(chief.name,'守碑的石像');g.kill(chief,p);sweep(g);assert(g.ready())
}
{// 49: one hero lights a stone in seconds; it stays lit for thirty; three at once open the way.
 const [w,crew,g]=world(49),[p,q,r]=crew,ids=['seatW','seatN','seatE'];sweep(g)
 let t=0;run(w,crew,12,()=>{put(p,g.point('seatW'));for(const m of g.mobs)m.gone=m.dead=true;t+=frameDt;if(g.seats?.[0].lit)return false});assert(t>5&&t<9,'alone: '+t)
 assert.equal(g.goal(p).title,'三座圆台一起亮  1 / 3')
 run(w,crew,32,()=>{put(p,{x:434,y:560});for(const m of g.mobs)m.gone=m.dead=true});assert(!g.seats[0].lit&&!g.flags.seatW,'it goes out')
 run(w,crew,12,()=>{crew.forEach((c,i)=>put(c,g.point(ids[i])));for(const m of g.mobs)if(!m.chief)m.gone=m.dead=true;if(g.flags.seatE)return false})
 assert(ids.every(id=>g.flags[id])&&!g.ready());assert(!g.threats.some(h=>h.shape==='mark'),'the rings are gone')
 run(w,crew,3.3);const chief=g.mobs.find(v=>v.chief&&!v.dead);assert.equal(chief.name,'唱票人');g.kill(chief,p);sweep(g);assert(g.ready())
 // A foe on the stone keeps it dark.
 const [w2,c2,g2]=world(49);sweep(g2);const b=g2.point('seatN'),m=g2.spawn('juror',b,'adds');m.stun=1e9
 run(w2,c2,3,()=>{put(c2[0],b);put(m,b)});assert.equal(g2.seats[1].k,0)
}
{// 50: the order is shown, a wrong star asks for another look, two wrong ones and the next star is pointed out.
 const [w,crew,g]=world(50),[p]=crew
 press(w,crew,g,p,'chart');assert(!g.chart?.order,'the hall has to be empty');sweep(g)
 press(w,crew,g,p,'dot1');assert(!g.chart.order)
 const look=()=>{press(w,crew,g,p,'chart',.8);assert.equal(g.chart.mode,'show');run(w,crew,8,()=>g.chart.mode==='show');assert.equal(g.chart.mode,'walk')}
 const clear=()=>{for(const m of g.mobs)if(!m.chief)m.gone=m.dead=true}
 look();assert.equal(g.chart.order.length,3);assert.equal(new Set(g.chart.order).size,3)
 const bad=()=>{const no=[1,2,3,4,5].map(i=>'dot'+i).find(id=>id!==g.chart.order[g.chart.k]&&!g.chart.order.slice(0,g.chart.k).includes(id));press(w,crew,g,p,no,.5);assert.equal(g.chart.mode,'');clear()}
 const order=[...g.chart.order];bad();look();assert.deepEqual(g.chart.order,order,'the same order again');assert(!g.threats.some(h=>h.next));bad();look();assert(g.threats.some(h=>h.next),'help after two tries');assert.equal(g.goal(p).id,order[0])
 for(let n=0;n<3;n++){
  if(n)look();assert.equal(g.chart.order.length,3+n)
  for(const id of [...g.chart.order])press(w,crew,g,p,id,.5)
  assert(g.flags['chart'+(n+1)]);clear()
 }
 assert(!g.ready());run(w,crew,3.3);assert(!g.threats.some(h=>h.shape==='mark'))
 const chief=g.mobs.find(v=>v.chief&&!v.dead);assert.equal(chief.name,'数星的人');g.kill(chief,p);sweep(g);assert(g.ready())
}
const fight=(heroes,hp=1)=>{
 const [w,crew,g]=world(51,heroes);sweep(g);for(const p of crew)put(p,{x:456,y:360})
 g.summon(crew[0]);const e=g.boss;run(w,crew,.1);g.cancel(e);e.pose='';e.mhp=1e9;e.hp=1e9*hp;e.stagger=0
 return [w,crew,g,e]
}
/** Runs one move to its end with every hero held where `where` says; returns the lowest health share of each. */
const act=(w,crew,g,e,move,where)=>{
 move();const low=crew.map(()=>1)
 for(let i=0;i<20/frameDt&&e.cast;i++){crew.forEach((p,j)=>{put(p,where(j,g.threats));p.shield=0;p.hp=p.mhp});e.x=456;e.y=250;w.tick();crew.forEach((p,j)=>low[j]=Math.min(low[j],p.hp/p.mhp))}
 return low
}
const pans=(g,i)=>{const [x,y]=g.z.pans[i];return {x,y}}
{// 天平: 2 to 1 is level, 3 to 0 is not, and somebody outside both pans is hurt alone.
 let [w,crew,g,e]=fight([1,4,8]);let low=act(w,crew,g,e,()=>{weigh(g,e);assert.equal(g.threats.filter(h=>h.pan).length,2)},j=>pans(g,j%2));assert(low.every(v=>v===1));assert(e.stagger>g.t,'he falters')
 ;[w,crew,g,e]=fight([1,4,8]);low=act(w,crew,g,e,()=>weigh(g,e),()=>pans(g,0));assert(low.every(v=>v<.9),low+'')
 ;[w,crew,g,e]=fight([1,4,8]);low=act(w,crew,g,e,()=>weigh(g,e),j=>j<2?pans(g,j):{x:456,y:400});assert(low[0]===1&&low[1]===1&&low[2]<.9);assert(!(e.stagger>g.t))
 ;[w,crew,g,e]=fight([1,4,8]);weigh(g,e);run(w,crew,1,()=>crew.forEach((p,j)=>put(p,pans(g,j%2))));assert.deepEqual(g.threats.filter(h=>h.pan).map(h=>h.n),[2,1],'the count is shown')
 ;[w,crew,g,e]=fight([1,4]);crew[1].dead=true;low=act(w,crew,g,e,()=>weigh(g,e),()=>pans(g,1));assert.equal(low[0],1,'one alone can stand level')
}
{// 同罪: together it is a scratch, alone it nearly kills. 各罪: apart is a scratch, stacked is worse.
 const named=(g,h)=>h.find(v=>v.share)||{x:456,y:360}
 let [w,crew,g,e]=fight([1,4,8]);const all=act(w,crew,g,e,()=>verdict(g,e),(j,h)=>named(g,h))
 ;[w,crew,g,e]=fight([1,4,8]);const spot=[{x:300,y:300},{x:456,y:400},{x:610,y:300}];const alone=act(w,crew,g,e,()=>verdict(g,e),j=>spot[j])
 assert(all.every(v=>v>.4&&v<1),all+'');assert(Math.min(...alone)<Math.min(...all)-.2,alone+' / '+all)
 const second=(where)=>{const [w,crew,g,e]=fight([1,4,8]);e.turned=true;return act(w,crew,g,e,()=>{verdict(g,e);assert.equal(g.threats.filter(h=>h.apart).length,3)},where)}
 const wide=second(j=>spot[j]),tight=second(()=>spot[1]);assert(wide.every(v=>v>.75&&v<1),wide+'');assert(tight.every((v,j)=>v<wide[j]-.15),tight+' / '+wide)
 const [,,g3,e3]=fight([1,4,8],.4);verdict(g3,e3);assert(g3.threats.some(h=>h.share))
}
{// 六钟对敲: every wave leaves room to stand, and gives time to walk there.
 for(let seed=0;seed<30;seed++){
  const [w,crew,g,e]=fight([1,4]);for(let i=0;i<seed;i++)g.rng();e.hp=2e8;bells(g,e);let waves=0,seen=null
  run(w,crew,12,()=>{
   if(!e.cast)return false
   if(e.cast!==seen){
    seen=e.cast;waves++;const lines=g.threats.filter(h=>h.shape==='line');assert.equal(lines.length,3);assert(e.cast.end-g.t>(waves>1?1:1.8))
    for(const [x,y] of [[456,276],[300,260],[620,300],[456,380],[350,360]])assert([...Array(16)].some((_,i)=>{const q=step({x,y},i*.39,i%2?34:52),n=nav(51).nearest(q.x,q.y);return !lines.some(l=>expose({...n,radius:6},l))}),'nowhere to stand near '+[x,y])
   }
   for(const p of crew)put(p,{x:456,y:360});e.x=456;e.y=250
  });assert.equal(waves,4)
 }
}
{// 一个人担: everybody stands with the one he names, and the verdict breaks. It happens once.
 let [w,crew,g,e]=fight([2,8,1],.2);const out=[]
 e.attackAt=0;g.bossTurn(e,crew[0],frameDt);assert(e.bore&&g.threats.some(h=>h.share))
 let low=1;run(w,crew,7,()=>{const h=g.threats.find(v=>v.share);if(h)for(const p of crew)put(p,h);said(crew[2],out);low=Math.min(low,...crew.map(p=>p.hp/p.mhp));if(!e.cast)e.attackAt=g.t+99})
 assert(e.stagger-g.t>5,'seven seconds to hit back');assert(low>.5);assert(out.some(s=>s.includes('总得有一个人来担'))&&out.some(s=>s.includes('先停下来')))
 assert(out.some(s=>playable.some(h=>vow(h)===s)),out.join('|'))
 ;[w,crew,g,e]=fight([2,8,1],.2);const hurt=act(w,crew,g,e,()=>bear(g,e,vow),j=>({x:300+j*150,y:300}));assert(hurt.every(v=>v<.75),hurt+'');assert(!(e.stagger>g.t))
}
{// Heroes run by the computer know where to stand.
 const [w,crew,g,e]=fight([1,4,8,2,11]),auto=()=>true
 weigh(g,e);const side=crew.map(p=>stand(g,p,g.threats.find(h=>h.pan),auto).pan);assert(Math.abs(side.filter(s=>s===1).length-side.filter(s=>s===2).length)<=1)
 g.cancel(e);e.turned=true;verdict(g,e);const spots=g.threats.filter(h=>h.apart).map(h=>stand(g,crew.find(p=>p.id===h.follow),h,auto))
 for(const a of spots)for(const b of spots)if(a!==b)assert(dst(a,b)>38)
}
{// The end, and the secret: no text of this place names 龙哥 or says who sat there.
 const [w,crew,g,e]=fight([1,4,8]),out=[];g.kill(e,crew[0]);run(w,crew,9,()=>said(crew[0],out));assert(out.some(s=>s.includes('第七口钟')))
 assert.equal(new Set(playable.map(vow)).size,playable.length)
 const text=JSON.stringify([dungeons[6],floors.map(i=>zones[i])])+playable.filter(h=>h!==1).map(vow)+readFileSync(new URL('../src/court.js',import.meta.url),'utf8')
 assert(!/未来|很多年以后|另一个龙哥|就是龙哥|老去的|龙哥/.test(text))
}
console.log('Court of seven: stone, ballots, stars, scale, shared verdict, six bells PASS')
