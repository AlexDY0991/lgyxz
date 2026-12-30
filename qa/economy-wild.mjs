// 野外打怪效率：脚本代打，比真人快。node qa/economy-wild.mjs 地图 等级 角色，例如 53 39 12
import {Game,frameDt} from '../src/game.js'
import {level,required} from '../src/loot.js'
import {seedRng,dst,U,heroes} from '../src/core.js'
import {live,expose,closest,at} from '../src/combat.js'
import {geared} from './runs.mjs'
const [zone,lv,hero]=process.argv.slice(2).map(Number),minutes=12
const w=new Game({rng:seedRng(7+hero*31+zone),online:true}),d=geared(hero,lv,4,6,hero);d.card=1
const p=w.join(d),go=c=>w.send(p,c);w.card?.(p,Date.now()+1e9)
// enter by travel; then stand among foes of one's own level
go({op:'travel',zone});for(let i=0;i<30;i++)w.tick()
const g0=p.scene,near=g0.mobs.filter(m=>Math.abs((m.lv||1)-lv)<=2)[0];if(near){p.x=near.x-40;p.y=near.y}
const xp0=d.xp,gold0=d.gold,bag0=new Set(d.bag.map(t=>t.uid)),st0=d.stone,fs0=d.forgeStone
let k={mob:0,elite:0,sig:0},deaths=0,was=false;const seen=new Set(),lvls={}
for(let i=0;i<minutes*60/frameDt;i++){
 if(i%5===0){const g=p.scene
  if(p.dead)go({op:'use'})
  else if(!(p.hold||p.dash)){
   if(p.hp<.55*p.mhp)go({op:'potion'})
   let rolled=false
   for(const h of g.threats)if(expose(p,h)&&h.end-g.t<=.3&&p.roll>0&&h.end>g.t){go({op:'roll',...at({x:p.x+30*Math.cos(p.a+1.6),y:p.y+30*Math.sin(p.a+1.6)})});rolled=true;break}
   if(!rolled){
    const ok=m=>live(m)&&!m.dummy&&m.foe!==false&&(m.lv||1)>=lv-4&&(m.lv||1)<=lv+2
    const v=closest(g.mobs,p,120,m=>live(m)&&m.aggro&&!m.dummy)||closest(g.mobs,p,4000,ok)
    if(v){if(p.lock!==v.id)go({op:'go',id:v.id})
     if(dst(p,v)<p.stat.reach*U+16+v.radius)for(const i of [3,0,1,2]){if(p.cool[p.book[i]]>g.t)continue;if(i===3&&!v.elite&&g.mobs.filter(q=>live(q)&&dst(q,p)<56).length<3)continue;go({op:'cast',i,...at(v)});break}}
   }}
 }
 w.tick()
 for(const m of p.scene.mobs)if(m.dead&&!seen.has(m.id)&&m.tags?.has(p.id)){seen.add(m.id);k[m.sig?'sig':m.elite?'elite':'mob']++;lvls[m.lv]=(lvls[m.lv]||0)+1}
 if(p.dead&&!was)deaths++;was=p.dead;w.flush();p.mail=[]
}
const f=60/minutes,ranks=[0,0,0,0,0];for(const t of d.bag)if(!bag0.has(t.uid))ranks[t.rank]++
console.log(JSON.stringify({zone:p.scene.z.id,lv,英雄:heroes[hero-1].name,每小时小怪:k.mob*f,精英:k.elite*f,野外首领:k.sig*f,金:Math.round((d.gold-gold0)*f),洗炼石:(d.stone-st0)*f,强化石:(d.forgeStone-fs0)*f,倒地:deaths,经验比:((d.xp-xp0)*f/((10+4*lv))).toFixed(0),装备:ranks.map(n=>n*f).join('/')}))
