/** 沙漏集市 (S5, floors 61-63) and 第五座钟楼 (M6, 64-67): what each floor asks
 * for, and what the two bosses do. No text says who the hooded buyer is. */
import {strict as assert} from 'node:assert'
import {readFileSync} from 'node:fs'
import {frameDt} from '../src/game.js'
import {dst,dungeons,step} from '../src/core.js'
import {inside} from '../src/combat.js'
import {zones,closed,openDungeons,routes} from '../src/world.js'
import {along,lengths} from '../src/stagecraft.js'
import {world,run,sweep,adds,put,press,said,closes,fight,move,reach} from './stage.mjs'

{
 for(const id of ['S5','M6']){if(closed.has(id))assert(!openDungeons().some(i=>dungeons[i].id===id));assert(dungeons.findIndex(d=>d.id===id)>6,'old saves count wins by position')}
 reach([...routes.S5,...routes.M6],['route','stalls','shades','plates'])
}
{// 61: he walks while somebody is behind him; seen or lost, he starts again from the last corner.
 const follow=(more,sec=1)=>{const [w,[p],g]=world('S5',61,[1]);g.calm=true;adds(g);run(w,[p],.2);put(p,{x:g.hood.v.x-60,y:g.hood.v.y+50});run(w,[p],.3);assert(g.hood.go);return [w,p,g,g.hood]}
 let [w,p,g,h]=follow();run(w,[p],3,()=>put(p,along(h.T,h.far,Math.max(0,h.at-100))));assert(h.at>80);assert(h.v.folk&&!g.mobs.includes(h.v),'nobody can strike him')
 h.lookAt=g.t;const was=h.at;run(w,[p],2.2,()=>put(p,h.v));assert(h.at<was&&g.mobs.length>=2,'seen');adds(g)
 h.at=90;h.lookAt=g.t;run(w,[p],2.2,()=>put(p,step(h.v,2.6,95)));assert(h.at>=90,'outside the ring he sees nobody')
 h.at=h.far[2]-10;h.back=0;h.lookAt=1e9;run(w,[p],7,()=>put(p,zones[61].spawn.length?{x:h.v.x-190,y:h.v.y+60}:p));assert(h.at<h.far[2]||h.stop,'lost')
 ;[w,p,g,h]=follow();let t=0;run(w,[p],160,()=>{t+=frameDt;put(p,h.look?step(h.v,2.6,100):along(h.T,h.far,Math.max(0,h.at-100)));adds(g);if(g.flags.trail)return false})
 assert(g.flags.trail&&t>15&&t<60,'the walk takes '+t);closes(w,[p],g,'替人开价的掮客');assert(!g.folk.length)
}
{// 62: seventy seconds; whoever goes round the three keeps them running, whoever does nothing loses time.
 for(const busy of [true,false]){
  const [w,[p],g]=world('S5',62,[1]);sweep(g);run(w,[p],.2);assert(g.jars);let t=0
  run(w,[p],busy?90:80,()=>{t+=frameDt;adds(g);if(busy){const low=g.jars.slice().sort((a,b)=>a.k-b.k)[0];if(low.k<.6&&!p.hold){put(p,g.point(low.id));w.send(p,{op:'use',id:low.id})}}else put(p,{x:450,y:430});if(g.flags.sand)return false})
  if(busy){assert(g.flags.sand&&t<72,'seventy seconds: '+t);closes(w,[p],g,'看库房的账房')}else assert(!g.flags.sand&&g.held<60,'they run dry')
 }
}
{// 收钟人: the bell he takes comes back when fetched; one stall of five keeps still; two of the three are robes.
 let [w,[p],g,e]=fight('S5',63,[1]);const full=p.mhp;move(g,0,p);run(w,[p],3);assert(p.debt&&p.mhp<full*.75);assert.equal(g.goal(p).title,'捡回你的小钟')
 run(w,[p],.3,()=>put(p,p.debt?.sign||p));assert(!p.debt&&p.mhp===full)
 move(g,0,p);run(w,[p],3,()=>put(p,step(e,g.t*2.2,70)));assert(!p.debt,'sidestepping the line is enough')
 for(const right of [true,false])for(let seed=1;seed<4;seed++){
  const [w,[p],g,e]=fight('S5',63,[1],seed);move(g,2,p);const marks=g.threats.filter(h=>h.stall),still=marks.filter(h=>!h.sway);assert(marks.length===5&&still.length===1)
  assert(dst(g.play.stand(g,p,marks[0]),still[0])<1);let low=1;run(w,[p],5.2,()=>{put(p,right?still[0]:marks.find(h=>h.sway));low=Math.min(low,p.hp/p.mhp)});assert(right?low>.95&&e.stagger>g.t:low<.85,right+' '+low)
 }
 ;[w,[p],g,e]=fight('S5',63,[1]);e.hp=e.mhp*.6;move(g,4,p);run(w,[p],1.6);const robes=g.mobs.filter(v=>v.kind==='standin');assert.equal(robes.length,2);assert(robes.every(v=>v.name===e.name||v.name));const n=g.threats.length
 g.kill(robes[0],p);assert(g.threats.length>n,'a robe bursts, after a warning');run(w,[p],16);assert(!g.mobs.some(v=>v.kind==='standin'&&!v.dead&&!v.gone),'the other one fades')
 // Leaving or winning gives every bell back.
 ;[w,[p],g,e]=fight('S5',63,[1]);move(g,0,p);run(w,[p],3);assert(p.debt);const out=[];g.kill(e,p);run(w,[p],8,()=>said(p,out));assert(!p.debt&&out.some(s=>s.includes('戴兜帽')))
}
{// 64: bags to three sluices. Who carries cannot fight, and walks slower.
 const [w,crew,g]=world('M6',64,[1,4,8]),[p,q]=crew;sweep(g);run(w,crew,.1);press(w,crew,g,p,'sluice1',.3);assert(!g.sluice.sluice1.n)
 press(w,crew,g,p,'pile',.9);assert.equal(p.load.kind,'bag');const m=g.spawn('sander',step(p,0,20),'adds');m.stun=1e9;run(w,crew,1.2,()=>{p.input={mx:0,my:0,run:false,attack:true}});assert.equal(m.hp,m.mhp,'no blows');g.cast(p,0,m);run(w,crew,.5);assert.equal(m.hp,m.mhp,'no skills');assert(p.slow>g.t)
 press(w,crew,g,p,'pile',.7);adds(g);press(w,crew,g,p,'sluice1',.9);assert(!p.load&&g.sluice.sluice1.n===1)
 let n=0;for(const id of ['sluice1','sluice2','sluice3'])while(!g.flags[id]&&n++<20){adds(g);press(w,crew,g,q,'pile',.8);adds(g);press(w,crew,g,q,id,.8)}
 assert(n<=8,n+' bags for three heroes');closes(w,crew,g,'不肯关闸的人')
 // Whoever falls drops the bag.
 const [w2,c2,g2]=world('M6',64,[1,4,8]);sweep(g2);press(w2,c2,g2,c2[0],'pile',.8);assert(c2[0].load);g2.hurt(c2[0],null,99,{must:true});c2[0].hp=0;c2[0].dead=true;w2.tick();assert(!c2[0].load)
}
{// 65: level with as many left as right; it runs away when everybody stands on one side.
 for(const fair of [true,false]){
  const [w,crew,g]=world('M6',65,[1,4,8]);sweep(g);run(w,crew,.2);assert(g.scale);let t=0
  run(w,crew,75,()=>{t+=frameDt;adds(g);const c=g.scale;crew.forEach((p,i)=>{const side=fair?(c.s>.08?0:c.s<-.08?1:i%2):0;put(p,fair&&i===2?{x:450,y:350}:g.plates[side]||p)});if(g.flags.level)return false})
  if(fair){assert(g.flags.level&&t<60,'level after '+t);closes(w,crew,g,'称沙子的人')}else assert(!g.flags.level&&g.scale.s<-.9)
 }
}
{// 66: the sun burns, the shade does not, and one walk with a shadow collects them all.
 const [w,crew,g]=world('M6',66,[1,4,8]),[p]=crew;sweep(g);run(w,crew,.2);assert(g.shades?.length===4&&g.grains.length===12);assert(g.burnAt>g.t+3,'time to walk to the shade')
 const burn=shade=>{let low=1;run(w,crew,2.5,()=>{adds(g);crew.forEach((c,i)=>put(c,shade?g.shades[i]:zones[66].sun?{x:zones[66].sun[0],y:zones[66].sun[1]}:c));low=Math.min(low,p.hp/p.mhp)});return low}
 run(w,crew,5,()=>crew.forEach((c,i)=>put(c,g.shades[i])));assert(burn(true)>.99);assert(burn(false)<.995)
 let t=0;run(w,crew,90,()=>{t+=frameDt;adds(g);if(g.flags.grains)return false;crew.forEach((c,i)=>{const s=g.shades[i],k=g.grains.find(h=>dst(h,s)<44);put(c,k||s)})});assert(g.flags.grains&&t<45,'collected after '+t)
 closes(w,crew,g,'站成日晷的人')
}
{// 沙时守.
 // 倒放: back to where you stood, then get out of it.
 for(const leave of [true,false]){const [w,crew,g,e]=fight('M6',67,[1,4,8]);move(g,0);const past=g.threats.filter(h=>h.past);assert.equal(past.length,3);let low=1,far=0;run(w,crew,6,()=>{const two=g.threats.some(h=>!h.past&&h.source===e.id&&h.shape==='circle');crew.forEach((p,i)=>{if(!two&&g.threats.some(h=>h.past))put(p,{x:330+i*120,y:450});else if(two&&leave)put(p,step(past[i],.8+i*2,120));low=Math.min(low,p.hp/p.mhp)})});assert(leave?low>.9:low<.88,leave+' '+low)}
 // 流沙: walking outward is not enough on its own to be safe in the middle, standing far out is.
 for(const far of [true,false]){const [w,crew,g,e]=fight('M6',67,[1,4,8]);move(g,2);let low=1;run(w,crew,7.5,()=>{crew.forEach((p,i)=>{if(far)put(p,step({x:zones[67].center[0],y:zones[67].center[1]+30},i*2.1,150));low=Math.min(low,p.hp/p.mhp)})});assert(far?low>.9:low<.85,far+' '+low)}
 // 三只沙漏: three heroes, three rings.
 for(const split of [true,false]){const [w,crew,g,e]=fight('M6',67,[1,4,8]);move(g,4);const pads=g.threats.filter(h=>h.hour);assert.equal(pads.length,3);run(w,crew,7,()=>crew.forEach((p,i)=>put(p,pads[split?i:0])));assert.equal(e.stagger>g.t,split)}
 const [w,crew,g,e]=fight('M6',67,[1,4,8]);move(g,4);const where=crew.map(p=>g.play.stand(g,p,g.threats.find(h=>h.hour),()=>true));assert.equal(new Set(where.map(o=>o.x+','+o.y)).size,3,'heroes run by the computer split up')
 g.cancel(e);move(g,6);const sky=g.threats.find(h=>h.shape==='all');assert(sky.safeList.length===2);let low=1;run(w,crew,4.2,()=>{crew.forEach((p,i)=>put(p,sky.safeList[i%2]));low=Math.min(low,...crew.map(p=>p.hp/p.mhp))});assert(low>.95)
 // The last quarter: leave the glasses alone.
 e.hp=e.mhp*.2;move(g,2);assert(e.last);g.cancel(e);const hp=e.hp;press(w,crew,g,crew[0],'hour1',1.2);assert(e.hp>hp,'turning it gives him time')
}
{
 const text=JSON.stringify([dungeons.filter(d=>['S5','M6'].includes(d.id)),...[...routes.S5,...routes.M6].map(i=>zones[i])])+readFileSync(new URL('../src/dune.js',import.meta.url),'utf8')
 assert(!/未来|很多年以后|另一个龙哥|就是龙哥|老去的|龙哥/.test(text))
}
console.log('The sands: the hooded buyer, three glasses, stalls and robes, sandbags, level floor, shadows, the last grain PASS')
