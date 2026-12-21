/** Field bosses on 钟鸣原野: each one fought by geared heroes at its level,
 * solo and as a party of three, with a simple player-like pilot (dodges red
 * marks, drinks potions, uses skills). Reports kill time and downs.
 * Run: node qa/fieldboss.mjs [--log] */
import { strict as assert } from 'node:assert'
import { Game,frameDt } from '../src/game.js'
import { seedRng,dst,dir,step } from '../src/core.js'
import { live,expose,closest,at } from '../src/combat.js'
import { zones } from '../src/world.js'
import { geared } from './runs.mjs'

const z1=zones[1]
export function fight(id,heroes,rank=2,seed=3,careless=false){
 const pack=z1.packs.find(g=>g.id===id),lv=z1.packLevels[id]
 const w=new Game({rng:seedRng(seed),online:true})
 const all=heroes.map(h=>w.join(geared(h,lv,rank,Math.min(6,lv>>2),h)))
 const g=w.scene(1)
 all.forEach((p,i)=>{w.detach(p);g.enter(p);const s=g.grid.nearest(...Object.values(step(pack,i*1.9+.4,95)));p.x=s.x;p.y=s.y})
 const boss=g.mobs.find(m=>m.group===id&&m.chief)
 assert.ok(boss?.sig,'field boss has a signature: '+id)
 let downs=0,time=0,seen=new Set(),calls=0,low=1
 const go=(p,c)=>w.send(p,c)
 const pilot=p=>{
  if(p.dead)return
  if(p.hp<.55*p.mhp)go(p,{op:'potion'})
  if(!careless)for(const h of g.threats)if(expose(p,h)&&h.end-g.t<=.3&&h.end>g.t&&p.roll>0){
   go(p,{op:'roll',...at(step(p,dir(h,p)+.4,60))});return
  }
  const v=closest(g.mobs,p,140,m=>live(m)&&m.aggro&&!m.dummy)||(live(boss)?boss:null)
  if(!v)return
  if(p.lock!==v.id)go(p,{op:'go',id:v.id})
  if(dst(p,v)<p.stat.reach*17.5+16+v.radius)for(const i of [3,0,1,2]){
   if(p.cool[p.book[i]]>g.t)continue
   go(p,{op:'cast',i,...at(v)});break
  }
 }
 for(let i=0;i<240/frameDt;i++){
  if(i%5===0)all.forEach(pilot)
  w.tick();w.flush();time+=frameDt
  for(const h of g.threats)if(h.source===boss.id&&!seen.has(h.id))seen.add(h.id)
  for(const p of all)low=Math.min(low,p.dead?0:p.hp/p.mhp)
  for(const p of all)if(p.dead&&!p.counted){p.counted=true;downs++}else if(!p.dead)p.counted=false
  if(!live(boss))break
 }
 calls=boss.calls.filter(c=>c.done).length
 return {id,name:boss.name,lv,heroes:heroes.join(','),killed:!live(boss),seconds:Math.round(time),downs,low:Math.round(low*100),marks:seen.size,calls}
}
if(process.argv[1]?.endsWith('/fieldboss.mjs')){
 const rows=[]
 for(const id of ['foreman','bellguard','bone','warden'])for(const team of [[1],[1,5,3]]){
  for(const careless of [false,true]){
   const r=fight(id,team,2,3,careless);if(!careless)rows.push(r)
   console.log(r.name,'Lv'+r.lv,'英雄 '+r.heroes,careless?'不躲':'会躲',r.killed?'击败':'未击败',r.seconds+'s','倒地 '+r.downs,'最低血量 '+r.low+'%','技能标记 '+r.marks,'召援 '+r.calls)
  }
 }
 for(const r of rows)assert.ok(r.marks>0,'used its skill: '+r.id)
 // A party of three at the boss's level should win.
 for(const r of rows.filter(r=>r.heroes.includes(',')))assert.ok(r.killed,'party beats '+r.id)
 console.log('PASS')
}
