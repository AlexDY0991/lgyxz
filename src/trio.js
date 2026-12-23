/** Three against three: finding six, filling empty places with bots, rounds,
 * and how a bot fights beside others. Best of three; a round is lost when a
 * whole side is down, nobody rises before the next one, everybody else keeps
 * watching. Same equal terms as the arena (src/arena.js).
 *
 * The server always has this; a browser gets it with the arena page
 * (src/ui/colosseum.js), so it takes what it needs from `kit` (src/duel.js)
 * instead of importing it a second time. */
export const SIZE=3,WINS=2,LIMIT=90,REST=3.4,OVER=25,WAIT=20,FIELD=31
/** What each side should have, and who can be it. */
const JOBS=['坦克','输出','治疗'],jobOf=h=>h.job==='增益'?'治疗':h.job
// Friendly skills that go to whoever stands under them; the rest guard oneself.
const given=new Set(['H04E','H10W','H11W','H13E','H04W'])
const spots=[[236,300],[624,300]],row={坦克:[56,0],输出:[0,-62],治疗:[-34,58]}

export default function trio(duels,kit){
 const {dst,dir,step,U,live,rest,player,createProfile,tally,playable,heroes,named,habit,COUNT,ASK}=kit
 const w=duels.world,job=p=>jobOf(heroes[p.hero-1])
 /** Those waiting: {who:[heroes who stay together], at}. Oldest first. */
 let line=[]
 const say=(p,text)=>duels.say(p,text)
 const all=d=>d.sides.flat()
 const share=p=>p.hp/p.mhp

 // ---- Bots -------------------------------------------------------------
 function bot(hero){
  const q=player(w.alloc(),createProfile(hero,true),true)
  q.data.name='机器人 '+heroes[hero-1].name
  return q
 }
 /** Complete a side: first the jobs nobody has, never the same hero twice. */
 function fill(side){
  const out=[...side]
  while(out.length<SIZE){
   const lack=JOBS.filter(j=>!out.some(p=>job(p)===j)),want=lack[0]||'输出'
   const pool=playable.filter(h=>jobOf(heroes[h-1])===want&&!out.some(p=>p.hero===h))
   out.push(bot(pool[Math.floor(w.rng()*pool.length)]))
  }
  return out
 }

 // ---- Matchmaking ------------------------------------------------------
 /** The best way to seat the first few groups on two sides: the oldest group
  * always plays, then as many people as possible, then as even as possible. */
 function seat(groups){
  let best=null
  const list=groups.slice(0,8),sides=[[],[]],size=s=>s.reduce((n,g)=>n+g.who.length,0)
  const go=i=>{
   if(i===list.length){
    const a=size(sides[0]),b=size(sides[1]),worth=(a+b)*10-Math.abs(a-b)
    if(!best||worth>best.worth)best={worth,total:a+b,sides:sides.map(s=>[...s])}
    return
   }
   for(const s of sides)if(size(s)+list[i].who.length<=SIZE){s.push(list[i]);go(i+1);s.pop()}
   if(i)go(i+1)
  }
  if(list.length)go(0)
  return best
 }
 const lineOf=p=>line.find(v=>v.who.includes(p))
 function drop(p,why){
  const v=lineOf(p)
  if(!v)return
  line=line.filter(q=>q!==v)
  if(why)for(const q of v.who)if(q!==p)say(q,why)
 }
 /** Who goes together with p, or '' after telling p why not. */
 function crew(p){
  const party=w.partyOf(p),who=party?w.mates(p).filter(q=>!q.disconnected):[p]
  if(who.length>1&&party.leader!==p.id){say(p,'由队长开始 3v3 匹配');return ''}
  if(who.length>SIZE){say(p,'3v3 最多 3 人一起，队伍现在有 '+who.length+' 人');return ''}
  // From the table at the end one may go straight on to the next match.
  for(const q of who)if(q.duel?.trio&&q.duel.phase==='over')exit(q)
  for(const q of who){
   const why=duels.busy(q,'arena')
   if(why){say(p,q===p?why:named(q)+' '+why);return ''}
  }
  return who
 }
 function op(p,c){
  switch(c.act){
  case 'queue':{
   if(lineOf(p))return
   const who=crew(p);if(!who)return
   for(const q of who){drop(q);duels.queue=duels.queue.filter(v=>v.p!==q);if(q!==p)say(q,'队长开始了 3v3 匹配，找到对手就会进场')}
   line.push({who,at:w.time});return
  }
  case 'unqueue':return drop(p,named(p)+' 取消了 3v3 匹配')
  case 'coach':{
   const who=crew(p);if(!who)return
   for(const q of who)drop(q)
   return start(fill(who),fill([]),!!c.hard)
  }
  case 'yield':
   if(p.duel?.trio)p.duel.phase==='over'?exit(p):leave(p)
   return
  }
 }
 function match(){
  if(!line.length)return
  for(const v of [...line]){
   const gone=v.who.find(p=>!w.people.has(p.id)||p.disconnected||p.duel)
   if(gone)drop(gone,named(gone)+' 离开了，3v3 匹配已取消')
  }
  // A group with somebody in a fight or a dungeon keeps its place meanwhile.
  const free=line.filter(v=>v.who.every(p=>!duels.busy(p,'arena'))),best=seat(free)
  if(!best||best.total<2*SIZE&&w.time-free[0].at<WAIT)return
  const [a,b]=best.sides.map(s=>s.flatMap(g=>g.who))
  line=line.filter(v=>!best.sides.some(s=>s.includes(v)))
  start(fill(a),fill(b))
 }

 // ---- A match ----------------------------------------------------------
 function place(d,p){
  const [x,y]=spots[p.side],[ahead,down]=row[job(p)]||[0,0],same=d.sides[p.side].filter(q=>job(q)===job(p)).indexOf(p)
  Object.assign(p,p.scene.grid.nearest(x+(p.side?-ahead:ahead)-(p.side?-1:1)*26*same,y+down+30*same))
  p.a=dir(p,{x:spots[1-p.side][0],y:p.y})
 }
 function start(a,b,hard=false){
  const g=duels.ground(FIELD,[...a,...b]),real=[a,b].map(s=>s.every(p=>!p.bot))
  const d={id:w.alloc(),kind:'arena',trio:true,hard,scene:g,sides:[a,b],heat:[50,22],wins:[0,0],round:0,secs:0,phase:'rest',next:0,start:0,end:0,at:{x:430,y:300}}
  d.sides.forEach((s,i)=>s.forEach(p=>{
   Object.assign(p,{even:'trio',duel:d,side:i,duelAsks:[],ranked:real[1-i],sum:{dealt:0,healed:0,falls:0}})
   g.enter(p,{x:spots[i][0],y:spots[i][1]})
  }))
  duels.queue=duels.queue.filter(v=>!v.p.duel)
  duels.list.add(d);round(d);return d
 }
 function clean(d){
  const g=d.scene
  g.pending=[];g.fields=[];g.pets=[]
  for(const p of all(d))Object.assign(p,{lock:0,target:0,hold:null,route:null,state:{},input:{}})
 }
 function round(d){
  const g=d.scene
  d.round++;d.phase='ready';d.start=g.t+COUNT;d.end=d.start+LIMIT
  clean(d)
  for(const p of all(d)){duels.fresh(p,g);place(d,p);p.eye=0;p.eyeAt=p.thinkAt=p.turnAt=p.wayAt=0}
 }
 function judge(d,side,why){
  const g=d.scene
  d.secs+=Math.round(g.t-d.start);d.phase='rest';d.last=side;d.why=why;d.next=g.t+REST
  if(side>=0)d.wins[side]++
  clean(d)
  for(const p of d.sides[side]||[])if(live(p))g.fx('rise',p,{who:p.id,c:'#ffcb78',r:28,flash:.2})
  if(Math.max(...d.wins)>=WINS||d.round>=2*WINS-1)finish(d)
 }
 const tableOf=(d,p)=>[p.side,1-p.side].map(i=>d.sides[i].map(q=>({name:q.bot?q.name:named(q),hero:q.hero,bot:q.bot,me:q===p,dealt:Math.round(q.sum.dealt),healed:Math.round(q.sum.healed),falls:q.sum.falls})))
 function report(d,p,win,why){
  if(p.bot)return
  ;(p.deeds??=[]).push({k:'duel'})
  p.mail.push({kind:'duel',mode:'trio',win,why,wins:[d.wins[p.side],d.wins[1-p.side]],secs:d.secs,ranked:p.ranked,hard:d.hard,rows:tableOf(d,p)})
  if(p.ranked&&w.people.has(p.id)){tally(p.data,'trio');if(win)tally(p.data,'trioWin')}
 }
 function finish(d){
  const [a,b]=d.wins
  d.phase='over';d.over=d.scene.t+OVER;d.winner=a===b?-1:a>b?0:1
  for(const p of all(d))report(d,p,d.winner<0?null:d.winner===p.side,'')
 }
 function fell(p){
  const d=p.duel,g=d.scene
  if(p.dead||d.phase!=='fight'){p.hp=Math.max(1,p.hp);return}
  Object.assign(p,{hp:0,dead:true,down:g.t,speed:0,hold:null,dash:null,route:null,lift:0,shield:0,ward:null})
  p.sum.falls++
  g.fx('fall',p,{who:p.id,c:'#db7262',r:28})
  for(const v of g.pets)if(v.owner===p)g.removePet(v)
  if(!d.sides[p.side].some(live))judge(d,1-p.side,'')
 }
 /** Somebody went away for good: a bot of the same hero carries on. */
 function replace(d,p){
  const s=d.sides[p.side],q=bot(p.hero),g=d.scene
  Object.assign(q,{even:'trio',duel:d,side:p.side,sum:p.sum,ranked:false})
  s[s.indexOf(p)]=q
  g.enter(q,{x:p.x,y:p.y})
  Object.assign(q,{a:p.a,hp:Math.round(share(p)*q.mhp),dead:p.dead})
  if(p.duel===d)Object.assign(p,{duel:null,even:false,sum:null})
 }
 /** Back to where one was, out of a match that is decided. */
 function exit(p){
  const h=p.home
  w.detach(p);Object.assign(p,{duel:null,even:false,sum:null});w.scene(h.zone).enter(p,h)
 }
 function leave(p){
  const d=p.duel,h=p.home
  report(d,p,false,'中途离开')
  w.detach(p);replace(d,p);w.scene(h.zone).enter(p,h)
  say(p,'你离开了 3v3，机器人接替了你')
 }
 function tick(){
  match()
  for(const d of [...duels.list]){
   if(!d.trio)continue
   run(d)
   // Nobody left to play for: the bots go too.
   if(!all(d).some(p=>!p.bot&&p.scene===d.scene))duels.list.delete(d)
  }
 }
 function run(d){
  const g=d.scene,t=g.t
  if(d.phase!=='over')for(const p of all(d))if(p.scene!==g)replace(d,p)
  if(d.phase==='over'){if(t>=d.over)duels.close(d)}
  else if(d.phase==='rest'){if(t>=d.next)round(d)}
  else if(d.phase==='ready'){if(t>=d.start){d.phase='fight';for(const p of all(d))g.fx('ping',p,{c:'#ffe4a2',r:24,who:p.id})}}
  else if(t>=d.end){
   // Time: more left standing wins, then more health left.
   const [a,b]=d.sides.map(s=>{const l=s.filter(live);return l.length*10+l.reduce((n,p)=>n+share(p),0)})
   judge(d,Math.abs(a-b)<.02?-1:a>b?0:1,'时间到')
  }
 }
 function view(p,out){
  const v=lineOf(p),d=p.duel
  if(v)out.trio={wait:Math.floor(w.time-v.at),found:Math.min(2*SIZE,line.reduce((n,q)=>n+q.who.length,0)),with:v.who.length}
  if(d?.trio)out.duel={kind:d.kind,trio:true,phase:d.phase,start:d.start,end:d.end,over:d.over||0,x:d.at.x,y:d.at.y,r:400,
   round:d.round,wins:[d.wins[p.side],d.wins[1-p.side]],last:d.last===undefined?undefined:d.last<0?null:d.last===p.side,why:d.why,
   teams:[p.side,1-p.side].map(i=>d.sides[i].map(q=>q.id))}
 }

 // ---- How a bot fights -------------------------------------------------
 /** Whom to go for: close, weak and already fought by others; a tank last.
  * Somebody close to killing a friend counts more for those who protect. */
 function pick(p,foes,mates,hard){
  if(p.tauntEnd>p.scene.t){const v=foes.find(v=>v.id===p.taunt);if(v)return v}
  const guard=job(p)==='坦克',cost=v=>dst(p,v)/(10*U)+share(v)*(hard?1.3:.7)+(job(v)==='坦克'?.35:0)+(v.id===p.eye?-.25:0)
   -mates.filter(m=>(m.eye||m.lock)===v.id).length*(hard?.35:.12)
   -(guard&&mates.some(m=>share(m)<.6&&dst(m,v)<60)?.4:0)+w.rng()*(hard?.1:.5)
  return foes.map(v=>[cost(v),v]).sort((a,b)=>a[0]-b[0])[0][1]
 }
 function think(p){
  const d=p.duel,g=p.scene,t=g.t,hard=d.hard||p.sharp
  p.input={}
  if(d.phase!=='fight')return
  const foes=d.sides[1-p.side].filter(live),mates=d.sides[p.side].filter(q=>q!==p&&live(q))
  if(!foes.length)return
  let q=foes.find(v=>v.id===p.eye)
  if(!q||!(p.eyeAt>t)){q=pick(p,foes,mates,hard);p.eye=q.id;p.eyeAt=t+(hard?.6:1.2)+g.rng()*.6}
  const near=foes.reduce((a,b)=>dst(p,b)<dst(p,a)?b:a),healer=job(p)==='治疗',far=p.stat.reach>=6,reach=p.stat.reach*U,gap=dst(p,q),close=dst(p,near)
  const weak=[p,...mates].filter(m=>dst(p,m)<7.5*U).sort((a,b)=>share(a)-share(b))[0],lone=healer&&mates.reduce((a,b)=>!a||share(b)<share(a)?b:a,null)
  if(!(p.turnAt>t)){p.turnAt=t+.7+g.rng()*1.1;p.swing=g.rng()<.5?-1:1;p.idle=g.rng()<(hard?.1:.3)}
  const on=dir(p,q),want=reach*(far?.75:.62)
  let a=null,run=false
  if(far&&close<46&&near.stat.reach<6){a=dir(near,p)+p.swing*.5;run=close<30&&share(p)<.5}
  else if(lone&&dst(p,lone)>7*U){a=dir(p,lone);run=true}
  else if(gap>want+10){a=on+p.swing*.2;run=gap>want+70}
  else if(!p.idle)a=on+p.swing*1.57
  // Stand apart from friends, so one blow does not catch everybody.
  const tight=mates.find(m=>dst(m,p)<22)
  if(tight&&gap<=want+40)a=dir(tight,p)
  if(a!==null&&!g.grid.clear(p,step(p,a,24))){
   // Something is in the way: walk round it, or turn the other way.
   if(gap>want+10){if(!(p.wayAt>t)){p.wayAt=t+.5;p.route=g.grid.path(p,q)};if(p.route?.length)a=undefined;else a=on}
   else{p.swing*=-1;a=on+p.swing*1.57}
  }
  p.input=a===undefined?{mx:0,my:0,run:true}:{mx:a===null?0:Math.sin(a),my:a===null?0:Math.cos(a),run,attack:!run&&gap<=reach+q.radius,aim:{x:q.x,y:q.y}}
  if(p.thinkAt>t)return
  p.thinkAt=t+(hard?.22:.5)+g.rng()*(hard?.2:.45)
  if(p.roll>0&&(near.busy>t&&close<70&&g.rng()<(hard?.35:.15)||far&&close<40&&g.rng()<(hard?.5:.25))){g.dodge(p,step(p,dir(near,p)+p.swing*.8,60));return}
  for(const i of [3,0,1,2]){
   const key=p.book[i],use=habit(p,key)
   if(p.cool[key]>t||g.rng()<(hard?.05:.25))continue
   let to=q
   if(use==='mend'||use==='guard'){
    if(given.has(key)){if(share(weak)>(use==='mend'?.75:.9)||key==='H10W'&&weak.shield>0)continue;to=weak}
    else if(close>170||key!=='H07W'&&share(p)>.95)continue
    else to=p
   }else if(healer&&i===3){
    // The great songs and tides are for when friends need them.
    if(share(weak)>.65&&foes.filter(v=>dst(p,v)<5*U).length<2)continue
   }else if(gap>use[0]*U)continue
   g.cast(p,i,{x:to.x,y:to.y,manual:true})
   return
  }
 }
 return {op,tick,run,view,think,fell,drop,start,fill,seat,bot,leave,get line(){return line}}
}
