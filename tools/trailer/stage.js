/** Stages real fights with the game's own rules and renderer, for filming. */
import {Game,frameDt} from '../../src/game.js'
import {Theatre} from '../../src/terrain.js'
import {createProfile} from '../../src/loot.js'
import {zones} from '../../src/world.js'
import {seedRng,skills,step,dir} from '../../src/core.js'
const W=1920,H=816,mk=()=>{const c=document.createElement('canvas');document.body.append(c);return c},a=mk(),b=mk(),view=new Theatre(a,b),mix=mk();mix.width=W;mix.height=H
view.resize(W,H,1)
const lerp=(x,y,k)=>x+(y-x)*k,ease=k=>k*k*(3-2*k),px=k=>Math.min(1,Math.max(0,k))
const pan=(...p)=>(t,L)=>{const k=ease(px(t/L)),n=p.length-1,i=Math.min(n-1,Math.floor(k*n)),q=k*n-i;return p[i].map((v,j)=>lerp(v,p[i+1][j],q))}
const ringOf=(c,n,r,kind,o=0)=>Array.from({length:n},(_,i)=>[kind,...Object.values(step({x:c[0],y:c[1]},o+(i+.55*Math.sin(i*3.7))*6.283/n,r*(1+.34*Math.sin(i*5.3+1))))])
const C=[442,322]
// heroes: [id,x,y]; foes: [kind,x,y,scale]; act: [second, slot, x, y] or [second, function]
export const clips={
 longge1:{zone:14,len:2.4,heroes:[[1,330,250]],foes:[...ringOf([420,215],5,16,'acolyte'),['drake',455,205]],act:[[.25,0,2,420,215],[.95,0,0,425,212],[1.35,0,1]],cam:pan([375,235,165],[405,222,130])},
 longge2:{zone:7,len:4.2,heroes:[[1,...C]],foes:[...ringOf(C,9,44,'acolyte'),['drake',500,300],['drake',385,305]],act:[[.45,0,3],[1.5,0,1],[2.3,0,0,480,320]],cam:pan([442,316,250],[442,312,190],[442,312,215])},
 moli1:{zone:11,len:2.6,heroes:[[9,330,400]],foes:Array.from({length:6},(_,i)=>['soldier',400+i*17,372-i*7]),act:[[.35,0,2,300,415],[1.05,0,0,480,340]],cam:pan([375,388,210],[425,365,165])},
 moli2:{zone:5,len:3.6,heroes:[[9,420,320]],foes:[...ringOf([470,300],7,30,'mirror'),['wing',500,270]],act:[[.3,0,3],[1.2,0,1,470,300],[2.2,0,0,500,285]],aim:[470,300],cam:pan([440,312,235],[446,305,180])},
 daqi1:{zone:6,len:2.6,heroes:[[8,420,400]],foes:ringOf([470,350],7,20,'mirror'),act:[[.3,0,1,470,350],[1.5,0,0,470,350]],cam:pan([448,376,190],[460,358,140])},
 daqi2:{zone:3,len:3.9,heroes:[[8,425,370]],foes:[...ringOf([470,320],9,28,'soldier'),['anchor',480,300]],act:[[.3,0,3,470,320]],cam:pan([452,336,240],[462,326,180])},
 u2:{zone:24,len:1.7,heroes:[[2,400,350]],foes:ringOf([470,310],7,20,'mirror'),act:[[.05,0,3,470,310]],cam:pan([440,326,205],[458,316,165])},
 u3:{zone:14,len:1.7,heroes:[[3,680,440]],foes:ringOf([715,410],7,20,'acolyte'),act:[[.15,0,3,715,410]],cam:pan([700,424,200],[708,414,160])},
 u4:{zone:5,len:1.7,heroes:[[4,420,330],[1,448,322]],foes:ringOf([455,318],6,42,'mirror'),act:[[.15,0,3]],cam:pan([436,322,215],[436,320,185])},
 u7:{zone:10,len:1.7,heroes:[[7,300,400]],foes:ringOf([322,390],7,34,'scribe'),act:[[.15,0,3]],cam:pan([308,395,215],[308,392,180])},
 u10:{zone:18,len:1.7,heroes:[[10,440,330],[1,470,322]],foes:ringOf([450,325],7,44,'ray'),act:[[.15,0,3]],cam:pan([448,322,215],[448,320,185])},
 u11:{zone:19,len:1.7,heroes:[[11,430,330]],foes:ringOf([430,330],8,38,'soldier'),act:[[.15,0,3]],cam:pan([430,322,205],[430,318,175])},
 u12:{zone:25,len:1.7,heroes:[[12,420,330]],foes:Array.from({length:6},(_,i)=>['iron',445+i%3*18,318-Math.floor(i/3)*20]),act:[[.15,0,3,480,305]],cam:pan([440,320,195],[452,312,160])},
 u13:{zone:4,len:1.7,heroes:[[13,430,360]],foes:ringOf([475,325],7,22,'spike'),act:[[.15,0,3,475,325]],cam:pan([450,340,205],[462,328,170])},
 raid7:{zone:7,boss:true,len:9,heroes:[[1,452,338],[9,384,376],[8,512,374],[2,352,340],[4,420,392],[12,486,322],[3,418,322]],auto:true,
  act:[[.6,0,3],[1.0,1,3],[1.5,2,3,446,290],[2.2,3,3,446,285],[2.6,4,3],[3.0,5,3,446,285],[3.4,6,3,446,290],[4.6,0,0,446,285],[5.0,1,0,446,280],[5.4,2,1,446,300],[5.8,5,1],[6.3,0,1],[6.8,2,0,446,290]],cam:pan([446,288,330],[446,292,280],[446,284,235])},
 raid3:{zone:3,boss:true,len:3,heroes:[[1,420,290],[9,362,318],[8,454,318],[13,398,328]],auto:true,act:[[.4,1,3],[.9,2,3,406,250],[1.5,0,3],[1.9,3,3,406,250]],cam:pan([406,250,300],[406,254,245])},
 raid6:{zone:6,boss:true,len:3,heroes:[[1,470,330],[9,412,354],[8,502,354],[7,450,362]],auto:true,act:[[.4,2,3,454,290],[1.0,0,3],[1.4,1,0,454,290],[1.8,3,3]],cam:pan([454,294,285],[454,298,235])},
 raid4:{zone:4,boss:true,len:3,heroes:[[1,488,330],[9,428,350],[8,514,352]],auto:true,act:[[.4,0,3],[1.0,1,3],[1.5,2,1,468,290]],cam:pan([468,292,275],[468,296,225])}
}
let sim
window.begin=async name=>{
 const c=clips[name],z=zones[c.zone],game=new Game({rng:seedRng(772)}),ps=c.heroes.map(([h])=>game.join(createProfile(h,true))),p=ps[0]
 for(const q of ps)q.scene?.leave(q)
 const s=game.scene(c.zone,c.boss?{id:'film',origin:c.zone,size:c.heroes.length,training:false,high:false,paid:false,elapsed:0}:undefined)
 ps.forEach((q,i)=>{const [,x,y]=c.heroes[i];s.enter(q,{x,y});Object.assign(q,{x,y});if(i&&q.team===undefined);q.a=Math.PI})
 s.clear=!c.boss;s.mobs=[];s.pets=[]
 for(const f of c.foes||[]){const v=s.spawn(f[0],{x:f[1],y:f[2]},'film',1);v.x=f[1];v.y=f[2];v.a=dir(v,p);v.aggro=p.id;v.hp=Math.min(v.mhp,c.hp||420);v.attackAt=s.t+.5+(v.id%7)*.23}
 if(c.boss){s.summon(p);for(let i=0;i<20;i++){game.tick();game.flush()}for(const q of ps){const [,x,y]=c.heroes[ps.indexOf(q)];q.x=x;q.y=y}}
 const mid=c.aim||(s.boss?[s.boss.x,s.boss.y]:c.foes?.length?[c.foes[0][1],c.foes[0][2]]:[p.x,p.y]);for(const q of ps)q.a=dir(q,{x:mid[0],y:mid[1]})
 const [x,y,w]=c.cam(0,c.len);view.targetWidth=w/1.22;await view.setZone(z,{x,y,model:c.heroes[0][0]})
 sim={c,game,ps,p,s,t:0,todo:c.act.slice()}
 // Draw a little before filming so that bodies and pictures have arrived.
 for(let i=0;i<6;i++){const t0=performance.now();view.draw(game.snapshot(p),{x,y:y+9},1/30,true);a.getContext('webgl2').finish();await new Promise(r=>setTimeout(r,i<5?400:20))}
 game.flush();return Math.round(c.len*30)
}
window.next=()=>{
 const {c,game,ps,p,s}=sim,t=sim.t+=1/30
 for(const q of ps){q.hp=Math.max(q.hp,q.mhp*.7);q.dead=false}
 while(sim.todo.length&&sim.todo[0][0]<=t){const [,who,slot,x,y]=sim.todo.shift(),q=ps[who],foe=s.boss||s.mobs.find(m=>m.hp>0)||q;q.cool={};q.energy=999;game.send(q,{op:'cast',i:slot,x:x??foe.x,y:y??foe.y,manual:true})}
 if(c.auto)for(const q of ps)if(s.boss&&!q.target)q.target=s.boss.id
 game.tick();const f=game.snapshot(p);f.points=c.boss?f.points:[];f.interact=null;f.objective=null
 for(const u of f.units){u.name='';if(!u.boss)u.nameless=true}
 game.flush()
 view.detail.hideNames=true;view.detail.hidden=false;view.detail.focusRing=false
 for(const e of f.events)view.event(e)
 const [x,y,w]=c.cam(t,c.len);view.targetWidth=w/1.22;view.draw(f,{x,y:y+9},1/30,true)
 const g=mix.getContext('2d');g.drawImage(a,0,0,W,H);g.drawImage(b,0,0,W,H);return mix.toDataURL('image/jpeg',.95)
}
window.ready=true
