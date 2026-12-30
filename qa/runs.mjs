/** Deterministic keyboard/click equivalent soak tests, no stat or damage overrides. */
import { Game,frameDt } from '../src/game.js'
import { createProfile,level,guideStep,better,MAX_UP,upCost,pointsLeft,SKILL_CAP,required,guide,addItem } from '../src/loot.js'
import { mainStat } from '../src/gear.js'
import { LEVEL_CAP,soloRaid,playable,seedRng,dst,dir,U,step,heroes } from '../src/core.js'
import { live,expose,closest,at,inside } from '../src/combat.js'
import { routes } from '../src/world.js'
import { VIGIL,TOWER,RIFT,ROOMS } from '../src/vigil.js'
import { WEEKLY,weekStart } from '../src/decree.js'
import { plain } from '../src/boons.js'
import { plainMark } from '../src/marks.js'
import { strict as assert } from 'node:assert'

const report=process.argv.includes('--log')
/** A character at level lv in seven pieces of the given quality (0-4) and
 * enhancement, with skill points spent: what a real player brings. */
export function geared(hero,lv,rank,up=0,seed=1){
 const d=createProfile(hero,false,'试炼'+hero),rng=seedRng(seed+hero*7)
 d.xp=required(lv);d.quest=127;d.tasks=guide.map(s=>s.id);d.gold=2000
 d.bag=[];d.serial=0
 for(let s=0;s<7;s++){
  const t=addItem(d,rank,s,-1,rng,lv)
  for(const a of [...t.fx,...t.ex])if(a[0]==='str'||a[0]==='int')a[0]=mainStat(hero)
  d.equip[s]=t.uid;if(up)t.up=Math.min(MAX_UP,up)
 }
 d.up=Array(7).fill(Math.min(MAX_UP,up))
 let n=lv-1;d.pts=[0,0,0,0]
 while(n>0){const i=[3,0,1,2].filter(i=>d.pts[i]<SKILL_CAP[i]).sort((a,b)=>(a===3?-9:d.pts[a])-(b===3?-9:d.pts[b]))[0];if(i===undefined)break;d.pts[i]++;n--}
 return d
}
const argOf=(k,v)=>{const i=process.argv.indexOf(k);return i>0?Number(process.argv[i+1]):v}
const kit=process.argv.includes('--lv')?{lv:argOf('--lv',20),rank:argOf('--rank',2),up:argOf('--up',0)}:null
export function play(hero,area,count=1,training=false,gear=kit,ai=0,scenario={}){
 const normal=area==='story'
 const w=new Game({rng:seedRng(scenario.seed??(1135+hero+argOf('--seed',0)*101)),online:!training})
 // scenario.week: under 本周钟令, in the week with that number.
 const echo=scenario.week?WEEKLY:0;if(scenario.week)w.now=()=>weekStart(scenario.week)+36e5
 // --own puts each hero's 25-level skill in the slot it suits best.
 const own=process.argv.includes('--own')
 const make=h=>{
  const d=gear&&!normal?geared(h,gear.lv,gear.rank,gear.up,h):createProfile(h,!normal)
  if(own)d.books[h-1][({1:2,3:2,4:2,7:2,12:2})[h]??1]=heroes[h-1].mastery.id
  return d
 }
 const p=w.join(make(hero)),all=[p]
 // --team 1,4,3 picks the party (leader first); otherwise the next heroes in order.
 const team=scenario.team??(process.argv.includes('--team')?process.argv[process.argv.indexOf('--team')+1].split(',').map(Number):null)
 if(!training)for(let j=1;j<count;j++)all.push(w.join(make(team?.[j]??playable[(playable.indexOf(hero)+j)%playable.length])))
 const cardUntil=scenario.cardUntil??(kit?.lv>20?w.now()+30*864e5:0)
 if(cardUntil)for(const member of all)w.card(member,cardUntil)
 const go=(p,c)=>w.send(p,c)
 const start=(id)=>{
  if(!training&&count>1){
   // A party: the leader invites everyone, calls the dungeon, the rest confirm.
   for(const q of all.slice(1)){go(p,{op:'party',act:'invite',id:q.id});go(q,{op:'party',act:'accept',party:p.party})}
   go(p,{op:'travel',zone:id,ai,echo})
   for(const q of all.slice(1))go(q,{op:'party',act:'ready'})
  }else go(p,{op:'travel',zone:id,training,bots:count-1,ai,echo})
 }
 // night: 守夜战, climb: 回响之塔. They end by falling, so how far counts.
 const trial={night:VIGIL,climb:TOWER,rift:RIFT}[area]
 // Compare boss floors with the same initial RNG state, independent of the
 // duration, loot rolls and actions spent on trash in earlier rooms.
 if(scenario.lastFloor??process.argv.includes('--last-floor')){
  assert(['M1','M2'].includes(area)&&!training&&!ai)
  w.begin(all,routes[area].at(-1),false)
 }else if(!normal)start(trial??routes[area][0])
 let deaths=0,zPrev=0,gPrev='',logAt=0,done=false,time=0,summary={},changes=0,battle=0,checks=0
 let goalEnabled=true
 function pilot(p,idx){
  let g=p.scene,z=g.z.id,d=p.data
  const time=g.t
  if(p.dead){if(!g.z.party||!g.bossActive&&g.t-p.down>9)go(p,{op:'use'});return}
  if(g.clear){
   if(normal){go(p,{op:'travel',zone:level(d)>=11?5:1});return}
   return
  }
  if(p.offer){
   const choice=trial===RIFT&&!g.trial.n?argOf('--path',0):p.offer.indexOf(plain(p.offer))
   go(p,{op:'boon',i:choice})
  }
  if(p.dealt)go(p,{op:'mark',i:plainMark(p.dealt,p.marks)})
  if(p.hold||g.reviveAt||p.dash)return
  if(!p.bot){
   for(const d of g.drops.values()){
    if(!d.team.includes(p.id))continue
    if(d.rolling)go(p,{op:'lootVote',id:d.id,choice:'need'})
    else if(dst(p,d)<37)go(p,{op:'use',id:d.id})
   }
  }
  if(p.hp<.6*p.mhp)go(p,{op:'potion'})
  const goal=g.goal(p),b=g.boss
  if(!idx&&report&&(gPrev!==goal.title||logAt<w.time)){
   console.log(Math.floor(w.time),p.hero,level(d),p.scene.z.name,goal.title,goal.id,Math.round(p.hp),b&&b.hp|0,Math.round(p.x),Math.round(p.y))
   gPrev=goal.title;logAt=w.time+20
  }
  if(!p.bot&&normal&&d.quest===127)return
  // The first steps ask for the vendor, the backpack and the forge.
  if(!p.bot&&normal&&!g.t-p.lastHit>3){
   const s=guideStep(d)
   if(s?.id==='g4'&&z===8&&dst(p,g.point('merchant'))<40)go(p,{op:'gear',action:{op:'buy',i:0,tier:0}})
   if(s?.id==='g5'){const t=d.bag.find(t=>!d.equip.includes(t.uid)&&t.slot<6);if(t)go(p,{op:'gear',action:{op:'equip',uid:t.uid}})}
   if(s?.id==='g6')go(p,{op:'gear',action:{op:'upgrade',i:0}})
   if(s?.id==='g2'&&p.roll>0)go(p,{op:'roll',x:p.x+20,y:p.y})
  }
  // A story played to its end reports itself; here it is taken as played.
  if(!p.bot&&normal){const t=guideStep(d)?.id==='g7'&&z===8&&level(d)>=3&&dst(p,g.point('wick'))<40?'luna':goal.tale;if(t){go(p,{op:'tale',id:t});return}}
  // Like a player: wear whatever is better, enhance with spare coin.
  if(!p.bot&&normal&&!d.trial&&g.t-p.lastHit>3&&Math.floor(time*2)%20===0){
   const t=d.bag.find(t=>t.page<2&&better(d,t))
   if(t)go(p,{op:'gear',action:{op:'equip',uid:t.uid}})
   // Points go to the ultimate first, then evenly across the rest.
   if(pointsLeft(d)>0){const order=[3,0,1,2].filter(i=>d.pts[i]<SKILL_CAP[i]).sort((a,b)=>(a===3?-9:d.pts[a])-(b===3?-9:d.pts[b]));if(order.length)go(p,{op:'gear',action:{op:'skillUp',i:order[0]}})}
   const k=d.up.indexOf(Math.min(...d.up)),c=upCost(d.up[k]+1,d.bag.find(t=>t.uid===d.equip[k])?.lv)
   if(!guideStep(d)&&d.up[k]<MAX_UP&&d.soul>=c[2]&&d.gold>c[0]*1.5&&d.bless>=c[1])go(p,{op:'gear',action:{op:'upgrade',i:k}})
  }
  let way=null
  if(g.hush&&time>=g.hush.from-.15&&time<=g.hush.until)return
  const through=p.roll>0&&g.meetHand(p)
  if(through){go(p,{op:'roll',...at(through)});return}
  for(const u of g.players)if(u.dead&&g.rescues&&!u.disconnected){way=u;break}
  // Use only the public marks and normal movement/roll commands.
  const purple=g.threats.filter(h=>h.rift&&h.end>time)
  if(purple.length&&!process.argv.includes('--ignore-clock')){
   const marked=o=>purple.some(h=>expose({...o,radius:p.radius},h))
   if(marked(p)){
    const escape=Array.from({length:16},(_,j)=>step(p,j*Math.PI/8,66))
    const to=[...purple,...escape,...escape.map(o=>step(p,dir(p,o),100))].find(o=>!marked(o)&&g.grid.clear(p,o))
    if(to){go(p,{op:p.roll&&purple[0].end-time<.3?'roll':'go',...at(to)});return}
   }
   if(purple[0].end-time<.55){go(p,{op:'stop'});return}
  }
  for(let h of g.threats){
   if(h.rift)continue
   if(h.hand)continue
   const place=g.stand(p,h,()=>true)
   if(place){way=at(place);continue}
   if(z===7&&h.step){
    if(p.roll&&dst(p,h)>76){go(p,{op:'roll',...at(h)});return}
    way=at(h);continue
   }
   if(h.shape==='soak'){
    let lead=g.players.find(v=>v.id===h.follow),helper=g.players.find(v=>v.id!==h.follow&&live(v)&&(g.players.length<4||!g.lastSoak.includes(v.id)))
    if(p===lead&&helper)way=helper
    else if(p===helper)way=lead
   }else if(z===6&&g.points.some(x=>x.mark>time&&!x.used)&&g.boss.cast){
    way=g.points.find(x=>x.mark>time&&!x.used)
   }else if(z===6&&h.safe)way=h.safe
   else if(h.follow===p.id&&h.bell&&time<h.freeze){
    let bell=g.point(h.bell)
    way=step(h,dir(h,bell),64)
   }else if(h.safeList)way=closest(h.safeList,p)
   else if(h.support&&p.extra){way=g.points.find(q=>q.mark>g.t&&!q.used)}
   else if(expose(p,h)&&h.end-time<=.26&&p.roll>0&&h.end>time){
    const spot=step(p,h.to?dir(h,h.to)+Math.PI/2:dir(h,p)+.55,52)
    go(p,{op:'roll',...at(spot)});return
   }
  }
  // The scripted floors say where help is wanted, step by step.
  const job=!way&&g.play?.errand?.(g,p,()=>true)
  if(job){
   const near=dst(p,job),foe=closest(g.mobs,p,job.use&&!p.load?120:60,m=>m.aggro&&!m.dummy&&g.grid.clear(p,m))
   if(p.hold)return
   if(job.use&&(!foe||p.load)){if(near>21)go(p,{op:'go',...at(job)});else go(p,{op:'use',id:job.use});return}
   if(!job.use&&near>(job.hold??20)){go(p,{op:'go',...at(job)});return}
   if(!job.use&&!foe){go(p,{op:'stop'});return}
  }
  // 星盘室: everyone remembers their own stars and waits on them.
  if(z===50&&g.chart?.mode==='walk'){
   const c=g.chart,k=c.order.findIndex((_,i)=>i>=c.k&&i%all.length===idx)
   if(k>=0){
    const s=g.point(c.order[k])
    if(dst(p,s)>14)go(p,{op:'go',...at(s)});else if(k===c.k)go(p,{op:'use',id:s.id})
    return
   }
  }
  let v=closest(g.mobs,p,106,m=>m.aggro&&!m.dummy&&g.grid.clear(p,m))
  if(z===7&&g.run.solo&&!way){
   if(p.extra&&g.points.some(q=>q.kind==='mechanism'&&!q.lit)){go(p,{op:'extra'});return}
   if(!p.extra)v=closest(g.mobs,p,Infinity,m=>m.kind==='acolyte')||v
  }
  if(!v&&g.bossActive)v=b
  v=g.mobs.find(q=>live(q)&&q.jar&&q.jar!==p.id)||v
  if(!v&&Number.isInteger(goal.id))v=g.mobs.find(t=>t.id===goal.id&&live(t))
  if(!v&&goal.x!=null&&dst(p,goal)<65)v=closest(g.mobs,goal,90,u=>!u.dummy)
  if(way){
   if(dst(p,way)>(z===3?3:16))go(p,{op:'go',...at(way)})
   else if(way.id&&(!way.player||way.dead))go(p,{op:'use',id:way.id})
   else go(p,{op:'stop'})
  }else if(v){
   if(p.lock!==v.id)go(p,{op:'go',id:v.id})
   const r=dst(p,v)
   if(r<p.stat.reach*U+16+v.radius){
    if(v.boss&&p.extra&&p.hp<.75*p.mhp&&z===4)go(p,{op:'extra'})
    if(p.book[2]==='T01'&&p.state.rewindUntil>time&&!(p.cool.T01>time)){
     go(p,{op:'cast',i:2,...at(v)});return
    }
    const skills=p.hero===2?[1,3,0,2]:[3,0,1,2]
    for(let i of skills){
     if(p.cool[p.book[i]]>time||i===3&&!v.elite&&!v.boss&&g.mobs.filter(q=>live(q)&&dst(q,p)<56).length<3)continue
     if(p.book[i]==='T01')continue
     if(p.book[i][3]==='X'){go(p,{op:'cast',i,...at(v)});break}
     if((p.hero===2&&i===2&&r>51)||(p.hero===6&&i===2&&p.hp>.7*p.mhp))continue
     if(p.hero===1&&i===2&&r<42&&v.boss)continue
     if(p.hero===3&&i===2&&r<30)continue
     if(p.hero===5&&i===2&&p.hp>=.86*p.mhp)continue
     if(p.hero===3&&i===1&&!v.cast)continue
     if(p.hero===4&&i===2&&p.shield)continue
     if(p.hero===8&&i===2&&p.ward)continue
     if(p.hero===9&&i===2&&r>51)continue
     if(i===3&&v.boss&&v.cast?.refs.some(q=>q.end-time<.6))continue
     go(p,{op:'cast',i,...at(v)})
     break
    }
   }
  }else{
   if(goal.zone!==z){start(goal.zone);return}
   if(!goal.x)return
   let key=goal.id
   if(z===14&&g.sync&&g.sync.end>g.t&&g.sync.who===p.id)return
   const point=g.point(key)
   let spot=point||goal
   if(dst(p,spot)>21){go(p,{op:'go',...at(spot)});return}
   if(g.event||!point||idx&&point.kind==='exit')return
   if(point.kind==='boss'&&g.players.some(q=>!q.bot&&dst(q,point)>110))return
   go(p,{op:'use',id:key})
  }
 }
 let last=0
 for(let i=0;i<(normal?7200:2700)/frameDt;i++){
  if(i%5===0)for(let j=0;j<all.length;j++)pilot(all[j],j)
  w.tick()
  if(i%16===0){
   const f=w.snapshot(p)
   if(i%160===0){assert.ok(JSON.stringify(f).length<200000);checks++}
   if(report&&f.mail.length)for(let m of f.mail)if(m.text&&m.text!==last){console.log('  '+m.text);last=m.text}
  }
  w.flush()
  if(p.scene.z.id!==zPrev){summary[p.scene.z.id]=w.time|0;zPrev=p.scene.z.id;changes++}
  if(p.scene.bossActive)battle+=frameDt
  let down=all.filter(v=>v.dead).length
  if(down&&!p.hadDown){deaths++;scenario.onDown?.(zPrev,Math.floor(w.time))}
  p.hadDown=!!down
  if(normal?p.data.quest===127:p.scene.clear){done=true;break}
  if(deaths>(normal?60:count>1?14:6)||changes>(normal?60:13))break
 }
 const r={hero:heroes[hero-1].name,area,count,training,done,seconds:w.time|0,battle:battle|0,deaths,
  ending:p.scene.z.id,at:[p.x|0,p.y|0],dead:p.dead,reviveAt:p.scene.reviveAt,boss:p.scene.bossActive,hp:p.hp|0,guide:p.scene.goal(p).title,stages:summary,level:p.stat.lv,checks}
 if(trial)r.reached=p.scene.trial?.done||0
 if(!done&&report)console.log('failed',r,p.data.tasks,p.scene.flags,p.scene.mobs.filter(live).map(t=>[t.group,t.name,t.hp|0,t.x|0,t.y|0]).slice(0,14))
 if(trial===RIFT){
  r.done=r.reached===ROOMS
  r.cracks=p.scene.trial?.cracks;r.strikes=p.scene.trial?.strikes
 }
 return r
}
if(process.argv[1]?.endsWith('/runs.mjs')){
 const [area='S1',name='1',count='1']=process.argv.slice(2)
 const output=[]
 for(const a of area==='all'?['S1','S2','M1','M2','story'].concat(LEVEL_CAP>=30?['S3','M3','M4']:[],LEVEL_CAP>=40?['S4','S5','M5','M6']:[]):[area]){
  for(const h of name==='all'?playable:[Number(name)]){
   let n=a.startsWith('M')?Math.max(soloRaid(a)?1:3,Number(count)):a==='night'||a==='climb'||a==='rift'?Number(count):1
   let r=play(h,a,n,process.argv.includes('--bots'),kit,argOf('--ai',0))
   output.push(r)
   console.log(r.area,r.hero,r.count,r.done?'OK':'FAIL',r.seconds+'s','boss '+r.battle+'s',r.deaths+' downs',r.reached===undefined?'':'reached '+r.reached,r.done?'':r.ending+' '+r.at+' '+r.guide,r.area==='rift'?'marks '+r.cracks+'/'+r.strikes:'')
  }
 }
 if(output.some(r=>!r.done))process.exitCode=1
}
