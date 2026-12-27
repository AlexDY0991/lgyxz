import {dst,step} from './core.js'
import {materials,matter} from './gear.js'
import {touch,receiveItem,gearLine,gearIcon,better,ranks,record} from './loot.js'
import {KEEP,BACK} from './pk.js'

// Each physical item has exactly one entry, shared by the eligible clients.
// Keep the roster fixed at the kill. Changing teams can't transfer a vote.
const VOTE_TIME=30,GROUND_TIME=300
export class Drops {
 constructor(world){
  this.world=world
  this.pending=new Map()
 }
 material(scene,source,owner,material,count=1){
  // Individually rolled materials stay visible and collectible only by their owner.
  if(count>0)return this.place(scene,source,{material,count,rank:materials[material].rank},owner,[owner])
 }
 place(scene,source,item,owner,participants){
  if(owner.bot)return
  const voters=participants.filter(q=>!q.bot&&(q===owner||owner.party&&q.party===owner.party))
  if(!voters.length)return
  const team=voters.map(q=>q.id)
  const id='loot:'+this.world.alloc(),now=this.world.time
  const n=source.scattered||0
  source.scattered=n+1
  const pos={x:source.x,y:source.y},dest=step(pos,n*2.4+.35,12+Math.sqrt(n)*10)
  scene.grid.move(pos,dest.x-pos.x,dest.y-pos.y,false)
  const drop={id,...pos,item,team,start:scene.t,origin:{x:source.x,y:source.y},expires:now+GROUND_TIME}
  scene.drops.set(id,drop)
  if(item.rank>=3&&team.length>1){
   drop.rolling=true
   this.pending.set(id,{scene,drop,votes:new Map(),until:now+VOTE_TIME})
  }
  return drop
 }
 /** Something a fallen hero lost: the winner's party has the first half minute,
  * then whoever comes by; what stays lying goes back to its owner (feud.js). */
 spill(scene,source,item,team,owner){
  const id='loot:'+this.world.alloc(),now=this.world.time,n=source.scattered=(source.scattered||0)+1
  const pos={x:source.x,y:source.y},dest=step(pos,n*2.4,14+Math.sqrt(n)*10)
  scene.grid.move(pos,dest.x-pos.x,dest.y-pos.y,false)
  scene.drops.set(id,{id,...pos,item,team,owner,open:now+KEEP,start:scene.t,origin:{x:source.x,y:source.y},expires:now+BACK})
 }
 mine(d,p){return d.team.includes(p.id)||d.open<=this.world.time}
 vote(p,id,choice){
  const roll=this.pending.get(id)
  if(p.bot||!roll||roll.until<=this.world.time||p.disconnected||!roll.drop.team.includes(p.id)||
     roll.votes.has(p.id)||!['need','pass'].includes(choice))return
  roll.votes.set(p.id,choice)
  if(roll.votes.size===roll.drop.team.length)this.finish(roll)
 }
 finish({drop,scene,votes}){
  if(!this.pending.delete(drop.id))return
  const world=this.world,eligible=drop.team.map(id=>world.people.get(id)).filter(Boolean)
  const scores=eligible.filter(p=>votes.get(p.id)==='need').map(p=>({p,value:1+Math.floor(world.rng()*100)}))
  const best=Math.max(...scores.map(s=>s.value))
  const ties=scores.filter(s=>s.value===best)
  const win=ties.length?ties[Math.floor(world.rng()*ties.length)].p:null
  const name=gearLine(drop.item)
  if(win){
   scene.drops.delete(drop.id)
   const t=receiveItem(win.data,drop.item)
   const where=t.page===2?'待取区':'背包'
   const result=win.name+' 以 '+best+' 点获得 '+name+(ties.length>1?'（同点抽签）':'')
   const details=eligible.map(p=>p.name+' '+(scores.find(s=>s.p===p)?.value??'弃')).join(' · ')
   for(const q of eligible){
    const line=result+(q===win?' · 已入'+where:'')
    q.scene.note(q,line,gearIcon(t),'loot')
    record(q.data,result,details,gearIcon(t))
    q.lootResult={line,details,end:world.time+7}
   }
  }else{
   drop.rolling=false
   for(const q of eligible)q.scene.note(q,'全员放弃 · '+name+' 留在原地，可自行拾取',gearIcon(drop.item))
  }
 }
 tick(){
  const w=this.world
  for(const roll of this.pending.values()){
   if(w.time>=roll.until||roll.drop.team.every(id=>roll.votes.has(id)||!w.people.has(id)))this.finish(roll)
  }
  if(w.frame%30===0)for(const scene of w.scenes){
   for(const d of scene.drops.values()){
    const over=d.expires<=w.time
    if(over||!d.open&&!d.team.some(id=>w.people.has(id))){scene.drops.delete(d.id);if(over&&d.open)w.feud.giveBack(d)}
   }
  }
 }
 pickup(scene,p,d){
  if(p.bot||!d||p.dead||p.disconnected||p.scene!==scene||d.rolling||!this.mine(d,p)||this.world.time>=d.expires)return
  if(dst(p,d)>38){scene.directions(p,d.x,d.y,d.id);return}
  if(!scene.grid.clear(p,d))return scene.note(p,'请绕到物品旁边拾取')
  if(!scene.drops.delete(d.id))return
  if(d.item.material){
   const {material,count,gem}=d.item,{name,icon}=matter(d.item),[box,key]=gem?[p.data.gems,gem-1]:[p.data,material]
   box[key]+=count;touch(p.data)
   scene.note(p,'拾取 '+name+' ×'+count+' · 现有 '+box[key]+' 颗',icon,'loot')
  }else{
   const item=receiveItem(p.data,d.item)
   const suffix=item.page===2?' · 背包已满，已放入待取区':better(p.data,item)?' · 按 B 换上':''
   scene.note(p,'拾取 '+ranks[item.rank]+' '+gearLine(item)+suffix,gearIcon(item),'loot')
  }
  scene.fx('loot',d,{to:{x:p.x,y:p.y},source:p.id,c:'#ffda87',r:12,personal:true})
 }
 view(p){
  const drops=[],rolls=[],now=this.world.time
  for(const d of p.scene.drops.values()){
   if(!this.mine(d,p)||d.expires<=now||dst(p,d)>510)continue
   const {id,x,y,item,start,origin,rolling}=d
   drops.push({id,x,y,item,rolling,start,origin,left:Math.ceil(d.expires-now)})
  }
  for(const {drop,until,votes} of this.pending.values()){
   if(!drop.team.includes(p.id))continue
   rolls.push({id:drop.id,item:drop.item,left:Math.ceil(until-now),choice:votes.get(p.id),count:votes.size,total:drop.team.length})
  }
  const result=p.lootResult
  return {drops,rolls,lootResult:result?.end>now?result:undefined}
 }
}
