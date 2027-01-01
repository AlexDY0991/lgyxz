// One real actor and one immobilised sparring partner. The same seed,
// starting positions and camera are used for both recordings.
import {Game} from '../src/game.js'
import {step,dir,seedRng} from '../src/core.js'
import {geared} from './runs.mjs'
export const FPS=20
export function sequence(style,i,fork=0,{hero=12,count=25,again=false,kill=false,elite=false}={}){
 const w=new Game({rng:seedRng(33),online:true,marks:false,swarm:false})
 const d=geared(hero,40,3,6,12)
 d.styles[hero-1]=style;d.forks={[hero+'.'+style]:Array(5).fill(fork)}
 const p=w.join(d);p.scene.leave(p)
 const g=w.scene(7)
 g.enter(p,{x:416,y:306});g.clear=true;g.mobs=[];g.pets=[]
 p.stat.crit=0;p.a=hero===9?1.71:1.94;p.invuln=0
 const support=[7,10,11,13].includes(hero)
 let ally
 if(support){
  const mate=geared(1,40,2)
  ally=w.join(mate);ally.scene.leave(ally);g.enter(ally,{x:367,y:329})
  ally.attackAt=1e8;ally.hp=ally.mhp*.3;p.hp=p.mhp*.55
  p.a=1.79
 }
 const o=step(p,p.a,support?(hero===11?48:hero===13?97:76):hero===8||hero===9?85:i===2?50:39)
 const v=Object.assign(g.spawn('soldier',o,'training'),{hp:kill?1:1e8,mhp:1e8,stun:1e7,aggro:p.id,speed:0,elite,affix:null,lv:40,a:dir(o,p)})
 p.attackAt=1e8;w.tick();w.flush()
 const frames=[]
 const aim=ally&&((hero===11||hero===10)&&i===1||hero===13&&i===2)?ally:v
 for(let j=0,n=0;j<count;j++){
  p.attackAt=1e8
  while(n<Math.floor(j*30/FPS)){w.tick();n++}
  if(j===2||again&&j===13)g.cast(p,i,{x:aim.x,y:aim.y,manual:true})
  const f=w.snapshot(p,false)
  const units=f.units.filter(u=>u.id===p.id||u.id===v.id||u.id===ally?.id)
  frames.push(structuredClone({zone:7,t:f.t,units,me:units.find(u=>u.id===p.id),events:f.events,points:[],threats:[],fields:f.fields}))
  w.flush()
 }
 return frames
}
