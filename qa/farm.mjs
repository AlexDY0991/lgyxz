/** Farming pace: heroes hunt a public zone for a while; reports kills,
 * experience and gold per minute, deaths and levels gained. */
import { Game,frameDt } from '../src/game.js'
import { createProfile,level,required } from '../src/loot.js'
import { seedRng,dst,U,heroes } from '../src/core.js'
import { live,expose,closest,at } from '../src/combat.js'

export function farm({zone=1,lv=1,count=1,minutes=10,hero=1,seed=7,climb=false}={}){
 const w=new Game({rng:seedRng(seed+hero*31+zone),online:true})
 const all=[]
 for(let j=0;j<count;j++){
  const d=createProfile((hero-1+j)%heroes.length+1,false)
  d.xp=required(lv);d.quest=127
  all.push(w.join(d))
 }
 const go=(p,c)=>w.send(p,c)
 for(const p of all)go(p,{op:'travel',zone})
 const start=all.map(p=>({xp:p.data.xp,gold:p.data.gold,bag:p.data.bag.length}))
 let kills=0,deaths=0
 const seen=new Set()
 function pilot(p){
  const g=p.scene
  if(p.dead){go(p,{op:'use'});return}
  if(p.hold||p.dash)return
  if(p.hp<.55*p.mhp)go(p,{op:'potion'})
  for(const h of g.threats)if(expose(p,h)&&h.end-g.t<=.3&&p.roll>0&&h.end>g.t){
   go(p,{op:'roll',...at({x:p.x+30*Math.cos(p.a+1.6),y:p.y+30*Math.sin(p.a+1.6)})});return
  }
  let v=closest(g.mobs,p,120,m=>live(m)&&m.aggro&&!m.dummy)||closest(g.mobs,p,2000,m=>live(m)&&!m.dummy)
  if(!v){if(dst(p,{x:g.z.spawn[0],y:g.z.spawn[1]})>30)go(p,{op:'go',x:g.z.spawn[0],y:g.z.spawn[1]});return}
  if(p.lock!==v.id)go(p,{op:'go',id:v.id})
  if(dst(p,v)<p.stat.reach*U+16+v.radius){
   for(const i of [3,0,1,2]){
    if(p.cool[p.book[i]]>g.t)continue
    if(i===3&&!v.elite&&g.mobs.filter(q=>live(q)&&dst(q,p)<56).length<3)continue
    go(p,{op:'cast',i,...at(v)});break
   }
  }
 }
 const frames=minutes*60/frameDt
 for(let i=0;i<frames;i++){
  if(i%5===0)for(const p of all)pilot(p)
  if(climb&&i%600===0){
   const L=level(all[0].data),want=L>=11?5:L>=5?2:1
   if(all[0].scene.z.id!==want)for(const p of all)go(p,{op:'travel',zone:want})
   if(L>=20){minutes=i*frameDt/60;break}
   if(i%(600*60)===0)console.log('  min',Math.round(i*frameDt/60),'lv',L)
  }
  w.tick()
  for(const p of all){const g=p.scene;for(const m of g.mobs)if(m.dead&&!seen.has(m.id)){seen.add(m.id);kills++}}
  for(const p of all){if(p.dead&&!p.wasDead)deaths++;p.wasDead=p.dead}
  w.flush()
 }
 const p=all[0],d=p.data
 return {zone,lv,count,hero:heroes[p.hero-1].name,kpm:+(kills/minutes).toFixed(1),
  xpm:Math.round((d.xp-start[0].xp)/minutes),gpm:+((d.gold-start[0].gold)/minutes).toFixed(1),
  drops:d.bag.length-start[0].bag,deaths,end:level(d)}
}
if(process.argv[1]?.endsWith('/farm.mjs')){
 const [zone='1',lv='1',count='1',minutes='10',hero='1']=process.argv.slice(2)
 console.log(farm({zone:+zone,lv:+lv,count:+count,minutes:+minutes,hero:+hero}))
}
