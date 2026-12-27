/** Three grounds without a road: 守夜战 (zone 68, keep the bell standing through
 * the waves), 回响之塔 (69) and 时间裂隙 (70). All three share the
 * clock, the blessings between fights, and how they pay. journey.js runs the
 * entries below like any scripted floor; g.trial holds what is going on. */
import {clamp,dst,step,heroes} from './core.js'
import {live,at,expose,animate,closest,inside,setHero} from './combat.js'
import {GOLD,SKY,here,named,crowd,quiet,nearFoe,pick} from './stagecraft.js'
import {echoLift} from './echo.js'
import {offer,plain,paths,blessing,RIFT,ROOMS} from './boons.js'
import {dayOf} from './quests.js'
import {grant,killXp,level,receiveItem,record,touch,gearName} from './loot.js'
import {makeItem} from './gear.js'

export {RIFT,ROOMS}
export const riftPay={gold:640,dust:8,forge:1}
export const TRIAL_LV=31,VIGIL=68,TOWER=69,WAVES=10,FULL=2
export const trialMax=id=>id===TOWER?2:id===RIFT?3:5
export const weekOf=ms=>Math.floor((dayOf(ms)+3)/7)
const PICK=25,REST=4
const snow=['frozen','frostwolf','mourner','hanger','snowmoth','icecrab'],sand=['sander','fennec','buyer','goldbug','brasscrab','sandray'],big=['burier','icelk','hourguard','dunelk']
const traits=['rage','ward','split','swift','burst','leech']
/** The strong ones, in turn: kind, signature (encounters.js), name. */
const lords=[['burier','echo','守阶人'],['dunelk','sand','踏沙的巨鹿'],['hourguard','toll','倒数的守卫'],['icelk','saw','撞门的巨鹿'],['verger','past','念名字的人'],['upstream','sand','找不到水的幼龙']]
export const FLOORS={clear:'清场',hold:'撑住',thief:'追钟贼',elite:'精英',boss:'首领'}

// ---- What this week and today hold ---------------------------------------
/** [week, best this week, best ever, highest floor paid this week] */
export function towerOf(p,now){const w=weekOf(now);return p.tower?.[0]===w?p.tower:[w,0,p.tower?.[2]||0,0]}
/** [day, runs today, best wave ever, runs ever] */
export function vigilOf(p,now){const d=dayOf(now);return p.vigil?.[0]===d?p.vigil:[d,0,p.vigil?.[2]||0,p.vigil?.[3]||0]}
export const vigilPay=(w,lv,full)=>{
 const n=Math.min(w,20),k=full?1:.3
 return {xp:Math.round(killXp(lv)*2.4*n*k),gold:Math.round((90+n*3)*n*k),dust:Math.round(.8*n*k),forge:full?Math.floor(n/3):0,items:full?(n>=5)+(n>=10):0}
}
export const floorPay=n=>({gold:300+30*n,dust:3+Math.floor(n/5),forge:2+Math.floor(n/10),item:n%10===0})
export const climbPay=(n,lv)=>({xp:Math.round(killXp(lv)*1.8*n),gold:22*n})

// ---- Shared clockwork -----------------------------------------------------
const size=g=>Math.max(1,here(g).length||g.players.length)
const spot=g=>g.z.bell||g.z.spawn
function start(g){
 g.trial={n:0,phase:'rest',until:g.t+REST+1,hp:1,bell:100,charge:0,kind:'',paid:new Set(),from:g.t}
 if(g.z.id===RIFT){
  Object.assign(g.trial,{limit:2*g.run.size+1,cracks:0,strikes:0})
  choose(g)
 }
 if(g.z.id===VIGIL)g.points.push({id:'gongNight',name:'守夜的钟',kind:'task',x:g.z.bell[0],y:g.z.bell[1]+24})
}
function ready(g,p){
 if(p.boons)return
 delete p.trialEnd
 p.boons={};p.usedRevive=true
 if(g.z.id!==RIFT)(g.trial.old??={})[p.id]=(g.z.id===TOWER?p.data.tower:p.data.vigil)?.[2]||0
 setHero(p,true)
}
/** One foe of the trial. prey: it wants the bell, not the heroes. */
function foe(g,kind,o,scale=1,prey=false){
 const v=g.spawn(kind,o,'trial',scale*(1+.55*((g.z.id===RIFT?g.run.size:size(g))-1)))
 v.home=at(spot(g).x?spot(g):{x:spot(g)[0],y:spot(g)[1]});v.free=true;v.prey=prey
 v.aggro=closest(g.players.filter(live),v,Infinity)?.id||0
 g.fx('smoke',v,{c:'#8fb7ff',r:20});return v
}
function lord(g,i,o,scale){
 const [kind,sig,name]=lords[i%lords.length],v=foe(g,kind,o,scale)
 Object.assign(v,{name,chief:true,elite:true,scale:v.scale*1.28,radius:14,mtough:80,tough:80,sig,sigAt:g.t+4,calls:[],base:v.mhp,crowd:99})
 g.announce(name+' 来了','','title');return v
}
/** Offers three to everyone who is here; whoever does not choose gets the plain one. */
function choose(g){
 const s=g.trial;s.phase='pick';s.until=g.t+PICK
 for(const p of g.players){
  ready(g,p)
  const first=g.z.id===RIFT&&!s.n&&heroes[p.hero-1].mastery
  p.offer=first?Object.keys(paths):offer(p.boons,g.rng)
  if(p.bot||p.disconnected)defaultPick(g,p)
 }
 g.advice=''
}
function defaultPick(g,p){
 take(g,p,p.offer.includes('steady')?0:p.offer.indexOf(plain(p.offer)))
}
function take(g,p,i){
 if(!Number.isInteger(i)||!p.offer?.[i])return
 const k=p.offer[i],b=blessing(k)
 if(g.z.id===RIFT&&(k==='surge'||k==='shelter')){
  const h=heroes[p.hero-1]
  p.loan=[h.skills[0].id,h.mastery.id,'T01',h.skills[3].id]
 }
 p.boons[k]=(p.boons[k]||0)+1;p.offer=null;setHero(p)
 g.fx('rise',p,{who:p.id,r:26,c:GOLD,flash:.2});if(!p.bot)g.note(p,'祝福「'+b.name+'」 · '+b.text,'','info')
}
/** Between two fights: the fallen stand up, everybody catches breath. */
function breathe(g,share){
 for(const p of g.players){
  if(p.dead){g.revive(p);p.usedRevive=true}
  p.hp=Math.min(p.mhp,p.hp+p.mhp*share)
 }
}
function open(g){
 for(const p of here(g)){ready(g,p);if(p.offer)defaultPick(g,p);const w=p.stat.bless?.ward;if(w)g.guard(p,p,p.mhp*w,12,GOLD)}
}
/** Over: pays everybody once and leaves the result on the screen. */
function finish(g,why){
 const s=g.trial
 if(s.phase==='over')return
 s.phase='over';s.why=why;g.clear=true;g.pending=[];g.threats=[];g.fields=[];g.advice='';g.reviveAt=0
 for(const v of g.mobs)v.gone=true
 g.mobs=[]
 for(const p of [...g.players]){settle(g,p);if(p.dead){g.revive(p);p.hp=p.mhp}}
}
function settle(g,p){
 const s=g.trial
 if(!s||p.bot||s.paid.has(p.id))return
 s.paid.add(p.id);p.offer=null
 const d=p.data,now=g.world.now(),lv=level(d),n=s.done||0,out={n,why:s.why||'提前离开'}
 if(g.z.id===RIFT){
  p.loan=null;p.boons=null;p.rising=false;delete p.state.rewindUntil
  setHero(p)
  if(n===ROOMS){
   const {gold,dust,forge}=riftPay
   d.forgeStone+=forge;grant(d,0,gold,dust)
   record(d,'时间裂隙',gold+' 金 · '+dust+' 星尘 · 强化石 ×'+forge,'g16')
   Object.assign(out,riftPay)
  }
  p.trialEnd=out
  return
 }
 if(g.z.id===TOWER){
  const t=towerOf(d,now),pay=climbPay(n,lv);out.best=n>(s.old?.[p.id]||0)
  d.tower=[t[0],Math.max(t[1],n),Math.max(t[2],n),Math.max(t[3],s.got?.[p.id]||0)]
  Object.assign(out,pay,s.won?.[p.id]);out.gold=pay.gold+(s.won?.[p.id]?.gold||0);grant(d,pay.xp,pay.gold,0)
 }else{
  const v=vigilOf(d,now),full=v[1]<FULL,pay=vigilPay(n,lv,full);out.best=n>(s.old?.[p.id]||0)
  d.vigil=[v[0],v[1]+(n?1:0),Math.max(v[2],n),v[3]+(n?1:0)]
  grant(d,pay.xp,pay.gold,pay.dust);d.forgeStone+=pay.forge;out.full=full
  out.items=[];for(let i=0;i<pay.items;i++)out.items.push(gift(g,p,i?.3:.12))
  Object.assign(out,{xp:pay.xp,gold:pay.gold,dust:pay.dust,forge:pay.forge})
 }
 if(n)record(d,(g.z.id===TOWER?'回响之塔 · 第 '+n+' 层':'守夜战 · 守住 '+n+' 波'),out.gold+' 金'+(out.forge?' · 强化石 ×'+out.forge:''),'g16')
 touch(d);p.trialEnd=out;g.updateLevel(p,lv)
}
/** A purple piece for its owner, sometimes an orange one. */
function gift(g,p,orange){
 const t=receiveItem(p.data,makeItem(g.rng()<orange?4:3,Math.floor(g.rng()*7),level(p.data),g.rng,-1,p.hero))
 g.note(p,'获得 '+gearName(t),'','loot');return {name:gearName(t),rank:t.rank,slot:t.slot}
}

// ---- 守夜战 ----------------------------------------------------------------
/** Health and blows grow with every wave; past the tenth they run away. */
export const nightHp=n=>.8*(1+.13*(n-1))*(n>WAVES?1.13**(n-WAVES):1)
export const nightHit=n=>.9+.07*n+(n>WAVES?.08*(n-WAVES):0)
function nextWave(g){
 const s=g.trial,n=++s.n,lead=size(g)
 open(g);s.phase='fight';s.kind='wave';s.hp=nightHp(n);g.menace=nightHit(n);s.queue=[]
 const list=n<4?snow.slice(0,3):n<7?snow:[...snow,...sand],count=Math.round((5+n*.55)*(1+.45*(lead-1)))
 for(let i=0;i<count;i++)s.queue.push([pick(g,list),1,i%5<2])
 if(n%3===0)s.queue.push([pick(g,big),.55,n%2===1])
 s.lord=n%5===0;s.nextAt=g.t;s.gate=Math.floor(g.rng()*4);s.total=s.queue.length+(s.lord?1:0)
 g.announce('第 '+n+' 波','','title')
}
function gateAt(g,i){const [x,y]=g.z.gates[i%g.z.gates.length];return step({x,y},g.rng()*6.28,g.rng()*16)}
function tickNight(g){
 const s=g.trial,t=g.t
 // They come through two gates at a time, a few every moment.
 if(s.queue.length&&t>=s.nextAt&&crowd(g)<9+3*size(g)){
  s.nextAt=t+1.5
  for(let i=0;i<Math.min(2+Math.floor(size(g)/2),s.queue.length);i++){const [k,scale,prey]=s.queue.shift();foe(g,k,gateAt(g,s.gate+(i%2)*2),scale,prey)}
  if(s.queue.length%6===0)s.gate++
 }
 if(!s.queue.length&&s.lord){s.lord=false;lord(g,s.n/5-1,gateAt(g,s.gate),.9)}
 if(s.bell<=0){finish(g,'钟碎了');return}
 if(s.queue.length||s.lord||!quiet(g))return
 s.done=s.n;s.bell=Math.min(100,s.bell+12);breathe(g,.3)
 if(s.n===WAVES){for(const p of here(g))g.note(p,'十波都守住了 · 后面的每一波更难，奖励也更多','','learn')}
 if(s.n%2===0)choose(g);else{s.phase='rest';s.until=t+REST+2}
}
/** Those who want the bell walk past the heroes and strike it. */
function hunt(g,e,dt){
 if(!e.prey||e.sig)return false
 const b=g.point('gongNight')
 if(!b)return false
 const [x,y]=g.z.bell,o={x,y:y+14}
 if(dst(e,o)>44){g.chase(e,o,33*(e.slowUntil>g.t?1-e.slow:1),dt,40);return true}
 e.speed=0
 if(g.t<e.attackAt)return true
 e.a=Math.atan2(x-e.x,y-e.y);e.attackAt=g.t+2.1;animate(e,'slam',g.t,.43)
 const s=g.trial;s.bell=Math.max(0,s.bell-(e.elite?3.6:1.6));s.hitAt=g.t
 g.fx('hit',{x,y},{c:GOLD,r:22,shake:.25})
 if(s.bell<35&&!s.warned){s.warned=true;g.announce('钟快裂开了 · 先打围着钟的敌人')}
 return true
}
/** The bell can be rung once enough have fallen: it throws them all back. */
const CHARGE=14
function ring(g,p){
 const s=g.trial
 if(s.charge<CHARGE){g.note(p,'钟还在蓄力 · 再击败 '+(CHARGE-s.charge)+' 只');return}
 g.channel(p,'敲钟',.8,()=>{
  if(s.charge<CHARGE)return
  s.charge=0;const o={x:g.z.bell[0],y:g.z.bell[1]}
  g.fx('nova',o,{c:GOLD,r:190,flash:.6,shake:1.4});g.announce(named(p)+' 敲响了守夜的钟')
  for(const v of [...g.mobs])if(live(v)&&dst(v,o)<250){
   if(!v.chief){const to=step(o,Math.atan2(v.x-o.x,v.y-o.y),Math.min(300,dst(o,v)+70));Object.assign(v,g.grid.clear(v,to)?g.grid.nearest(to.x,to.y):{});g.cancel(v);v.stun=g.t+2.4}
   g.hit(p,v,2.2)
  }
 })
}

// ---- 回响之塔 --------------------------------------------------------------
export const climbHp=n=>.62*(1+.10*(n-1))*1.055**(n-1)
export const climbHit=n=>.85*1.04**(n-1)
export const floorKind=(n,last,rng)=>n%5===0?'boss':n===1?'clear':pickOther(['clear','hold','thief','elite'],last,rng)
const pickOther=(list,not,rng)=>{const l=list.filter(k=>k!==not);return l[Math.floor(rng()*l.length)]}
function edgeSpot(g){
 const [cx,cy]=[440,370],a=g.rng()*6.28
 return step({x:cx,y:cy},a,120+g.rng()*60)
}
// Three sets of shuffled objectives. Consecutive bosses cannot repeat.
function riftKind(g,s,n){
 if(n%5===0)return 'boss'
 if(!s.deck?.length)s.deck=['clear','elite','hold','thief']
 return s.deck.splice(Math.floor(g.rng()*s.deck.length),1)[0]
}
// A purple pulse is checked once, at the end of its telegraph. The mark stays
// where it appeared. Overlapping circles count once per hero, even in a stack.
const violet='#d58aff'
function pulse(g,s,crew,ring=false){
 const end=g.t+1.8-.02*s.n
 // Never draw a safe centre under another player's dangerous annulus.
 const outer=98,inner=32,origins=ring?[]:crew.map(at)
 if(ring)for(const o of s.pulse.marks){
  if(origins.every(a=>dst(o,a)>outer+inner))origins.push(o)
 }
 const marks=origins.map(o=>({id:g.id(),...at(o),start:g.t,end,c:violet,rift:true,
  ...ring?{shape:'ring',r:outer,inner}:{shape:'circle',r:36+s.n}}))
 s.pulse={marks,end,ring}
 g.threats.push(...marks)
}
function clockStrike(g){
 const s=g.trial,crew=here(g),wave=s.pulse
 if(!wave){
  if(crew.length&&g.t>=s.nextPulse)pulse(g,s,crew)
  return
 }
 if(g.t<wave.end)return
 s.strikes++
 for(const h of wave.marks)g.fx('nova',h,{r:h.r,c:violet,flash:.26})
 for(const p of crew){
  if(p.invuln>g.t||!wave.marks.some(h=>expose(p,h)))continue
  s.cracks++
  g.fx('number',p,{text:'时裂',style:'word',who:p.id,c:violet,shake:1})
  if(s.cracks>=s.limit){finish(g,'时裂达到上限');return}
 }
 // The second pulse leaves the previous centre safe. On the last five
 // floors it follows every circle, instead of every other one.
 if(!wave.ring&&s.n>5&&(s.n>10||++s.pairs%2===1))pulse(g,s,crew,true)
 else{s.pulse=null;s.nextPulse=g.t+10-.23*s.n}
}
function nextFloor(g){
 const s=g.trial,n=++s.n,rift=g.z.id===RIFT,lead=rift?g.run.size:size(g)
 open(g)
 if(rift){s.nextPulse=g.t+3;s.pairs=0}
 s.kind=rift?riftKind(g,s,n):floorKind(n,s.kind,g.rng);s.phase='fight';s.end=0
 s.hp=rift?(4.35+.23*n)*(1+.18*(lead-1)):climbHp(n)
 g.menace=rift?.85+.025*n:climbHit(n)
 const pool=n<6?snow:n<11?[...snow,...sand]:[...sand,...snow],few=Math.round((3+Math.min(5,n*.18))*(1+.3*(lead-1)))
 const some=(k,scale=1)=>{for(let i=0;i<k;i++)foe(g,pick(g,pool),edgeSpot(g),scale)}
 if(s.kind==='clear')some(few+2)
 if(s.kind==='hold'){some(few);s.end=g.t+(rift?50:30);s.more=g.t+6}
 if(s.kind==='elite')for(let i=0;i<(n>20?3:2);i++)foe(g,pick(g,big),edgeSpot(g),.42)
 if(s.kind==='elite'||n>12&&s.kind==='clear'){const v=foe(g,pick(g,pool),edgeSpot(g));g.crown(v,pick(g,traits),.55);v.free=true}
 if(s.kind==='thief'){
  const v=foe(g,'buyer',edgeSpot(g),1.5);v.affix='hoard';v.name='偷钟贼';v.elite=true;v.scale*=1.12;s.thief=v.id;s.end=g.t+35;some(2)
 }
 if(s.kind==='boss'){
  if(rift)s.lord=pickOther(lords.map((_,i)=>i),s.lord,g.rng)
  lord(g,rift?s.lord:Math.floor(n/5)-1,{x:440,y:280},rift?2:.82)
 }
 g.announce('第 '+n+' 层 · '+FLOORS[s.kind],'','title')
}
function passed(g){
 const s=g.trial,n=s.done=s.n
 for(const v of g.mobs)if(live(v)&&!v.dead){v.gone=true;g.fx('smoke',v,{c:'#8fb7ff',r:22})}
 g.mobs=g.mobs.filter(v=>!v.gone);g.threats=[];breathe(g,g.z.id===RIFT?.24:.35)
 if(g.z.id===RIFT){
  s.pulse=null;g.fields=[];g.pending=[]
  for(const p of g.players)p.rising=false
  if(n===ROOMS)return finish(g,'裂隙已封闭')
  if(n%5===0)for(const p of here(g))g.restock(p)
  return choose(g)
 }
 if(n%5===0)for(const p of g.players){
  if(p.bot)continue
  g.restock(p)
  const d=p.data,t=towerOf(d,g.world.now())
  s.got??={};s.won??={}
  if(n<=Math.max(t[3],s.got[p.id]||0))continue
  // Paid at once: whoever falls on the next floor keeps it.
  const pay=floorPay(n),sum=s.won[p.id]??={gold:0,dust:0,forge:0,items:[]}
  s.got[p.id]=n;d.tower=[t[0],Math.max(t[1],n),Math.max(t[2],n),n]
  grant(d,0,pay.gold,pay.dust);d.forgeStone+=pay.forge;sum.gold+=pay.gold;sum.dust+=pay.dust;sum.forge+=pay.forge
  if(pay.item)sum.items.push(gift(g,p,clamp(.2+n*.01,0,.6)))
  g.note(p,'第 '+n+' 层首通奖励 · '+pay.gold+' 金 · '+pay.dust+' 星尘 · 强化石 ×'+pay.forge,'g15','loot');touch(d)
 }
 choose(g)
}
function tickTower(g){
 const s=g.trial,t=g.t
 if(g.z.id===RIFT){
  clockStrike(g)
  if(g.clear)return
 }
 if(s.kind==='hold'){
  if(t>=s.end)return passed(g)
  if(t>=s.more){
   const rift=g.z.id===RIFT,count=rift?g.run.size:size(g)
   s.more=t+(rift?8:6)
   if(crowd(g)<(rift?3+count:7+2*count))
    for(let i=0;i<(rift?1:2)+count;i++)foe(g,pick(g,s.n%2?snow:sand),edgeSpot(g),.7)
  }
  return
 }
 if(s.kind==='thief'){
  const v=g.mobs.find(v=>v.id===s.thief&&live(v))
  if(!v){s.kind='chase';return}
  if(t>=s.end){
   // Too late: it is gone, and its friends come instead.
   v.gone=true;g.mobs=g.mobs.filter(q=>q!==v);g.fx('smoke',v,{c:GOLD,r:30});s.kind='chase'
   for(let i=0;i<2;i++)foe(g,pick(g,big),edgeSpot(g),.5);g.announce('钟贼跑掉了 · 接应它的人来了')
  }
  return
 }
 if(quiet(g))passed(g)
}

// ---- What journey.js calls ------------------------------------------------
const tick=(g,dt)=>{
 if(!g.trial)start(g)
 const s=g.trial,crew=here(g)
 for(const p of g.players)ready(g,p)
 if(s.phase==='pick'&&(!g.players.some(p=>p.offer&&!p.disconnected)||g.t>=s.until)){
  if(g.z.id===RIFT)for(const p of g.players)if(p.offer)defaultPick(g,p)
  s.phase='rest';s.until=g.t+REST-1;return
 }
 if(s.phase==='rest'&&g.t>=s.until&&crew.length)return g.z.id===VIGIL?nextWave(g):nextFloor(g)
 if(s.phase==='fight')g.z.id===VIGIL?tickNight(g):tickTower(g)
}
const left=(g,s)=>Math.max(0,Math.ceil(s.until-g.t))
function task(g,p,make){
 const s=g.trial
 if(!s)return make('准备','马上开始')
 if(s.phase==='over'&&g.z.id===RIFT)return make('时间裂隙 · '+(s.done||0)+' / '+ROOMS,s.why)
 if(s.phase==='over')return make(g.z.id===TOWER?'爬到了第 '+(s.done||0)+' 层':'守住了 '+(s.done||0)+' 波',s.why)
 if(g.z.id===VIGIL){
  if(s.phase!=='fight')return make('准备第 '+(s.n+1)+' 波',s.phase==='pick'?'选一个祝福':left(g,s)+' 秒后开始')
  const e=g.mobs.filter(v=>live(v)&&v.prey&&dst(v,g.point('gongNight'))<90)[0]||nearFoe(g,p),many=s.queue.length+crowd(g)
  return make('第 '+s.n+' 波 · 还有 '+many+' 只',s.charge>=CHARGE?'钟蓄满了，到钟旁按 F 敲响':'别让它们围着钟打',e)
 }
 if(s.phase!=='fight')return make('准备第 '+(s.n+1)+' 层',s.phase==='pick'?'选一个祝福':left(g,s)+' 秒后开始')
 const sec=Math.max(0,Math.ceil(s.end-g.t)),e=nearFoe(g,p)
 const say={clear:['清场','打倒这一层的所有敌人'],elite:['精英','打倒这一层的所有敌人'],boss:['首领','打倒守层的首领'],hold:['撑住 '+sec+' 秒','时间到就算过关'],
  thief:['追上偷钟贼 · '+sec+' 秒','跑掉了会换来两个更强的敌人'],chase:['清场','打倒剩下的敌人']}[s.kind]
 return make('第 '+s.n+' 层 · '+say[0],say[1],s.kind==='thief'?g.mobs.find(v=>v.id===s.thief&&live(v)):e)
}
const shared={
 brief:'准备好就开始',tick,task,
 /** A hero goes down: with 不息 it stands up again by itself. */
 rise(g,p){
  if(!(p.boons?.again>0))return false
  p.boons.again--;p.rising=true
  g.after(1.3,()=>{p.rising=false;if(p.dead&&p.scene===g){g.revive(p);p.hp=p.mhp*.6;p.usedRevive=true}})
  return true
 },
 fail(g,why){if(!g.players.some(p=>p.rising||live(p)))finish(g,why)},
 quit(g,p){if(g.trial&&!g.trial.paid.has(p.id)&&!p.bot){settle(g,p)}p.boons=null;p.offer=null;p.rising=false},
 swell:(g,lv)=>(g.trial?.hp||1)*echoLift('P4',lv),
 pick(g,p,i){if(g.trial?.phase==='pick')take(g,p,i)},
 fallen(g){const s=g.trial;if(s&&g.z.id===VIGIL)s.charge=Math.min(CHARGE,s.charge+1)},
 view(g,p){
  const s=g.trial
  if(!s)return {n:0,phase:'rest',have:{}}
  return {n:s.n,phase:s.phase,left:s.phase==='fight'?0:left(g,s),kind:s.kind,offer:p.offer||undefined,have:p.boons||{},wait:s.phase==='pick'?g.players.filter(q=>q.offer).length:0,
   ...(g.z.id===RIFT?{cracks:s.cracks,limit:s.limit,pulse:s.pulse?(s.pulse.ring?'ring':'circle'):undefined}:{}),
   ...(g.z.id===VIGIL?{bell:Math.round(s.bell),charge:Math.min(1,s.charge/CHARGE),struck:g.t-(s.hitAt??-9)<.8}:{}),...(s.phase==='over'?{over:p.trialEnd||{n:s.done||0,why:s.why}}:{})}
 }
}
export const vigil={
 [VIGIL]:{...shared,hunt,
  use:(g,p,b)=>b.id==='gongNight'?ring(g,p):false,
  show:(g,p,b)=>b.id==='gongNight'?{spent:!(g.trial?.charge>=CHARGE),marked:g.trial?.charge>=CHARGE,repeat:true}:null,
  errand(g,p){
   const s=g.trial
   if(s?.phase!=='fight')return {x:g.z.spawn[0],y:g.z.spawn[1],hold:60}
   if(s.charge>=CHARGE&&crowd(g)>3)return {...at(g.point('gongNight')),use:'gongNight'}
   const e=g.mobs.find(v=>live(v)&&v.prey&&dst(v,g.point('gongNight'))<80)||nearFoe(g,p);return e&&(dst(e,g.point('gongNight'))<150||crowd(g)<4)?{...at(e),hold:g.grid.clear(p,e)?45:14}:{x:g.z.spawn[0],y:g.z.spawn[1],hold:110}
  }},
 [RIFT]:{...shared,swell:g=>g.trial?.hp||1},
 [TOWER]:{...shared,errand(g,p){const e=g.trial?.phase==='fight'&&(g.mobs.find(v=>v.id===g.trial.thief&&live(v))||nearFoe(g,p));return e?{...at(e),hold:60}:{x:440,y:400,hold:80}}}
}
