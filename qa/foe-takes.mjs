/** Isolated real encounter turns. No save or server. The cast and its
 * threat(s) come from tickMob, including the below-half health pattern. */
import {Playbill} from '../src/playbill.js'
import {step,dir} from '../src/core.js'
export const takes=[
 ['soldier','失声巡守','劈击',26,144],
 ['bee','针尾铃蜂','针雨',48,152],
 ['wing','碎晶翼兽','碎晶扇浪',47,175],
 ['warden','守钟巨像','空心回响',55,286],
 ['wyrm','蚀日古龙','蚀日 · 龙息追焰',64,316]
]
export function take([kind,title,cast,dist,width]){
 const d=new Playbill('H01R'),p=d.actor
 p.scene.leave(p)
 const archive=['curator','scribe','mirror'].includes(kind)
 const b=d.world.scene(archive?6:kind==='warden'?3:7)
 b.clear=true;b.pending=[];b.mobs=[];b.threats=[];b.pets=[]
 b.enter(p,{x:407,y:315})
 p.attackAt=Infinity;p.hp=p.mhp;p.a=2.19;p.invuln=0
 const m=b.spawn(kind,step(p,p.a,dist),'demo')
 const boss=kind==='warden'||kind==='wyrm'||kind==='curator'
 Object.assign(m,{boss,a:dir(m,p),aggro:p.id,mhp:10000,hp:kind==='wyrm'||kind==='curator'?4500:10000,
  // The dragon is shown past its turn at half health (swarm.js halfway).
  turned:true,step:kind==='warden'?3:kind==='wyrm'?1:0,round:0,attackAt:0,kiteAt:99})
 b.tickMob(m,1/30)
 if(m.cast?.name!==cast)throw Error(kind+' cast '+m.cast?.name+' instead of '+cast)
 const duration=m.cast.end-b.t
 const focus={x:(p.x+m.x)/2,y:(p.y+m.y)/2-(boss?18:1),width}
 return {d,b,p,m,focus,title,kind,cast,duration}
}
