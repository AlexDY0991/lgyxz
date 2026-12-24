/** 雪下驿站 (S4, floors 54-56) and 第四座钟楼 (M5, 57-60): what each floor asks
 * for, and what the two bosses do. No text says who the eighth keeper is. */
import {strict as assert} from 'node:assert'
import {readFileSync} from 'node:fs'
import {frameDt} from '../src/game.js'
import {dst,dungeons,step} from '../src/core.js'
import {inside,expose} from '../src/combat.js'
import {zones,closed,openDungeons,routes} from '../src/world.js'
import {trace} from '../src/frost.js'
import {world,run,sweep,adds,put,press,said,closes,fight,move,reach} from './stage.mjs'

{// Closed: no gate, no tab. Every point and mark can be walked to.
 for(const id of ['S4','M5']){if(closed.has(id))assert(!openDungeons().some(i=>dungeons[i].id===id));assert(dungeons.findIndex(d=>d.id===id)>6,'old saves count wins by position')}
 reach([...routes.S4,...routes.M5],['tracks','lees','hearths'])
}
{// 54: a foe near the basket has to go first; the storm is only felt away from a burning one.
 const [w,[p],g]=world('S4',54,[1]);press(w,[p],g,p,'fire1',.3);assert(!g.flags.fire1);g.calm=true;adds(g)
 press(w,[p],g,p,'fire1',1.4);assert(g.flags.fire1);assert(g.goal(p).title.includes('1 / 3'))
 const storm=where=>{g.stormAt=g.t;let low=1;run(w,[p],9,()=>{put(p,where);low=Math.min(low,p.hp/p.mhp)});return low}
 const by=storm(g.point('fire1')),out=storm({x:430,y:380});assert(by>.99&&out<.83,by+' '+out)
 for(const k of ['fire2','fire3'])press(w,[p],g,p,k,1.4);closes(w,[p],g,'封门的雪客')
}
{// 55: ask first, then the right bowl. A wrong one wakes three shadows.
 const [w,[p],g]=world('S4',55,[1]),out=[];press(w,[p],g,p,'guest1',.3);assert(!g.heard?.guest1,'the hall has to be empty');sweep(g)
 assert.equal(new Set(Object.values(g.wants||{})).size,Object.keys(g.wants||{}).length)
 press(w,[p],g,p,'guest1',.4);assert(g.heard.guest1);said(p,out);assert(out.some(s=>s.includes('说梦话')))
 const right=g.wants.guest1,wrong=['bowl1','bowl2','bowl3','bowl4'].find(b=>b!==right)
 press(w,[p],g,p,wrong,.3);assert.equal(p.load.id,wrong);const n=g.mobs.length;press(w,[p],g,p,'guest1',1);assert(!g.flags.guest1&&!p.load&&g.mobs.length>=n+3);sweep(g)
 for(const k of ['guest1','guest2','guest3','guest4']){press(w,[p],g,p,g.wants[k],.3);press(w,[p],g,p,k,1);assert(g.flags[k],k);if(k!=='guest4')adds(g)}
 closes(w,[p],g,'不打烊的伙计')
}
{// 掌柜: three bills freeze; the warm stove saves; the wall of snow has a way through; closing time can be argued with.
 let [w,[p],g,e]=fight('S4',56,[1]);move(g,0,p);let froze=0;run(w,[p],8,()=>{froze=Math.max(froze,p.stun-g.t)});assert(froze>1,'standing still under four bills')
 ;[w,[p],g,e]=fight('S4',56,[1]);const spots=[[330,420],[450,440],[570,420],[450,300]];move(g,0,p);froze=0;let seen=null,i=0;run(w,[p],8,()=>{if(e.cast!==seen){seen=e.cast;i++}const h=g.threats.find(v=>v.bill);if(h&&inside(p,h,h.r+4)){const [x,y]=spots[i%4];put(p,{x,y})}froze=Math.max(froze,p.stun-g.t)});assert(froze<1,'moving on is enough')
 for(const warm of [true,false]){
  const [w,[p],g,e]=fight('S4',56,[1]);move(g,2,p);const h=g.threats.find(v=>v.shape==='all');assert.equal(h.safeList.length,1);assert(dst(h.safeList[0],p)<330)
  let low=1;run(w,[p],5,()=>{put(p,warm?h.safeList[0]:{x:450,y:560});low=Math.min(low,p.hp/p.mhp)});assert(warm?low>.95:low<.8,warm+' '+low)
 }
 for(let seed=0;seed<12;seed++){// 三更雪: one of the three rows is free from end to end.
  const [w,[p],g,e]=fight('S4',56,[1],seed+1);move(g,4,p);const rows=[255,365,470];run(w,[p],.3)
  const walls=g.threats.filter(h=>h.shape==='line');assert(walls.length>7);const free=rows.filter(y=>[150,250,350,450,550,650,750].every(x=>!walls.some(l=>expose({x,y,radius:6},l))));assert.equal(free.length,1,'one gap, '+free)
  assert(walls.every(h=>h.end-g.t>1.4),'time to walk there')
 }
 const [w4,[p4],g4,e4]=fight('S4',56,[1]);move(g4,5,p4);assert(e4.cast.blue,'his closing time can be interrupted');const out=[];g4.kill(e4,p4);run(w4,[p4],5,()=>said(p4,out));assert(out.some(s=>s.includes('天亮了，都退房吧')))
}
{// 57: two sledges. More hands are faster, a foe stops it, and neither runs far ahead.
 const climb=n=>{const [w,crew,g]=world('M5',57,[1,4,8]);sweep(g);run(w,crew,3,()=>crew.forEach((p,j)=>{if(j<n)put(p,g.point('sledL'));else put(p,{x:450,y:590})}));return [w,crew,g,g.sleds[0].at]}
 const [,,,one]=climb(1),[w,crew,g,three]=climb(3);assert(one>30&&three>one*1.25&&three<one*1.9,one+' '+three)
 g.stormAt=1e9;run(w,crew,30,()=>{for(const p of crew)put(p,g.point('sledL'))});assert(g.sleds[0].wait&&g.sleds[0].done<.35,'it waits for the other')
 const m=g.spawn('mourner',g.point('sledR'),'adds');m.stun=1e9;run(w,crew,2,()=>{for(const p of crew)put(p,g.point('sledR'));put(m,g.point('sledR'))});assert.equal(g.sleds[1].at,0,'a foe beside it');sweep(g)
 let t=0;run(w,crew,160,()=>{t+=frameDt;const [l,r]=g.sleds,k=!g.flags.sledR&&(r.done<=l.done||g.flags.sledL)?'sledR':'sledL';for(const p of crew)put(p,g.point(k));if(g.mobs.length)adds(g);if(g.flags.sledL&&g.flags.sledR)return false})
 assert(g.flags.sledL&&g.flags.sledR);assert(t>20&&t<110,'the slope takes '+t)
 // 雪崩: safe behind any rock, not in the open.
 for(const safe of [true,false]){const [w,crew,g]=world('M5',57,[1,4,8]);sweep(g);run(w,crew,.2);g.begun=true;g.stormAt=g.t;let low=1;run(w,crew,6.5,()=>{crew.forEach((p,i)=>{put(p,safe?{x:zones[57].lees[i][0],y:zones[57].lees[i][1]}:{x:420+i*20,y:400});low=Math.min(low,p.hp/p.mhp)})});assert(safe?low>.97:low<.8,safe+' '+low)}
 closes(w,crew,g,'雪葬人')
}
{// 58: the light can always be led to the door, in a few touches, from where it starts.
 assert(trace({glass1:2,glass3:1,glass2:2,glass5:1,glass4:0}).door);assert(!trace({glass1:0,glass3:1,glass2:0,glass5:0,glass4:0}).door,'all five have to be lit')
 const [w,crew,g]=world('M5',58,[1,4,8]),[p]=crew;sweep(g);run(w,crew,.2);assert.equal(g.goal(p).title,'把灯光引到门上  '+g.lit+' / 5')
 assert.equal(g.beams.at(-1).cut||false,!!trace(g.face).loop);let n=0
 while(!g.flags.light&&n<16){const e=g.play.errand(g,p);assert(e?.use);press(w,crew,g,p,e.use,.6);adds(g);n++}
 assert(g.flags.light&&n<11,n+' touches');closes(w,crew,g,'擦镜子的人')
}
{// 59: every hero has a bell of their own; all of them have to ring at once.
 const [w,crew,g]=world('M5',59,[1,4,8]),[p,q]=crew,out=[];sweep(g);run(w,crew,.2);assert.equal(g.hung.length,3);assert.equal(new Set(g.hung.map(b=>b.tree)).size,3)
 const mine=g.hung.find(b=>b.who===p.id),his=g.hung.find(b=>b.who===q.id),empty=['pine1','pine2','pine3','pine4','pine5','pine6','pine7'].find(k=>!g.hung.some(b=>b.tree===k))
 press(w,crew,g,p,his.tree,.7);said(p,out);assert(!his.lit&&out.some(s=>s.includes('的钟')));press(w,crew,g,p,empty,.3);assert(g.blank[empty])
 press(w,crew,g,p,mine.tree,.8);assert(mine.lit>g.t+20);run(w,crew,29);assert(mine.lit<g.t,'it falls silent after 28 seconds')
 for(const c of crew)press(w,crew,g,c,g.hung.find(b=>b.who===c.id).tree,.8);assert(g.flags.bells);closes(w,crew,g,'摘钟的人')
}
{// 哑钟守: whoever acts while the finger is up is hurt; a crew that keeps still gets its moment.
 for(const still of [true,false]){
  const [w,crew,g,e]=fight('M5',60,[1,4,8]);move(g,0);let low=1;run(w,crew,5.4,()=>{crew.forEach((p,i)=>put(p,{x:380+i*60,y:430}));if(!still&&g.hush&&g.t>g.hush.from+.5)w.send(crew[0],{op:'cast',i:0,x:e.x,y:e.y,id:e.id});low=Math.min(low,crew[0].hp/crew[0].mhp)})
  assert(still?low>.95:low<.9,still+' '+low);assert.equal(e.stagger>g.t,still)
 }
 // A field of silence stops skills, not blows.
 let [w,crew,g,e]=fight('M5',60,[1,4,8]);const [p]=crew;g.field('mute',p,58,12,'#fff');run(w,crew,.1);assert(g.bars(p,'cast')&&!g.bars(p,'hit'));put(p,{x:p.x,y:p.y+120});assert(!g.bars(p,'cast'))
 // Half of the yard at a time.
 for(const good of [true,false]){const [w,crew,g,e]=fight('M5',60,[1,4,8]);put(e,{x:450,y:350});move(g,4);let low=1;run(w,crew,6,()=>{const h=g.threats.find(v=>v.shape==='cone'&&v.source===e.id);if(h)crew.forEach((p,i)=>put(p,step(e,h.a+(good?Math.PI:0)+(i-1)*.5,70)));low=Math.min(low,...crew.map(p=>p.hp/p.mhp))});assert(good?low>.9:low<.87,good+' '+low)}
 // The great bell: everybody beside it, or it hurts and he asks again later.
 for(const all of [true,false]){
  const [w,crew,g,e]=fight('M5',60,[1,4,8]),out=[];e.hp=e.mhp*.28;move(g,1);const h=g.threats.find(v=>v.toll);assert(h&&h.need===3)
  let low=1;run(w,crew,8.2,()=>{crew.forEach((p,i)=>put(p,all||i?h:{x:450,y:560}));said(crew[1],out);low=Math.min(low,crew[1].hp/crew[1].mhp)})
  assert.equal(!!e.rang,all);assert.equal(e.stagger>g.t,all);assert(all?low>.9&&out.some(s=>s.includes('钟响了')):low<.85,all+' '+low)
 }
 // Heroes run by the computer walk to it by themselves.
 ;[w,crew,g,e]=fight('M5',60,[1,4,8]);e.hp=e.mhp*.28;move(g,1);const b=g.threats.find(v=>v.toll);assert(inside(crew[2],{...b},999)&&dst(g.play.stand(g,crew[2],b),b)<2)
}
{// The secret: nothing here says who the eighth is.
 const text=JSON.stringify([dungeons.filter(d=>['S4','M5'].includes(d.id)),...[...routes.S4,...routes.M5].map(i=>zones[i])])+readFileSync(new URL('../src/frost.js',import.meta.url),'utf8')
 assert(!/未来|很多年以后|另一个龙哥|就是龙哥|老去的|龙哥/.test(text))
}
console.log('The snow: fires, bowls, bills, sledges, mirrors, name bells, silence PASS')
