/** How the seven caves behave (caves.js has the ground). Each has one rule of
 * its own; the parts are those of frost.js, and two more:
 *   hidden(g,p,b)   a point that is not there just now
 *   aim(g,p,say)    the line at the top of the screen
 *
 * 星矿深井 is dark. A hero sees as far as the lantern on their belt; the dead mine
 * lamps can be lit with F and burn for a while for everybody. Light is seen
 * from far off: something big comes to every lamp, and it carries more. */
import {dst,step} from './core.js'
import {live,at,inside} from './combat.js'
import {dayOf} from './quests.js'
import {here,foes,pick,GOLD,SKY,PALE} from './stagecraft.js'

/** 沙漏地宫's lowest floor: open for the first forty minutes of every three
 * hours, the same for everybody (UTC, so it moves through everyone's day). */
export const HOURS={every:3*3600e3,open:40*60e3}
export const hourLeft=now=>HOURS.open-now%HOURS.every
export const hourWait=now=>HOURS.every-now%HOURS.every
export const hourTurn=now=>Math.floor(now/HOURS.every)

/** Seconds a lamp burns, then rests; before it draws somebody; how far a
 * lantern and a lamp reach (what stands outside is not even sent). */
export const LAMP={burn:75,rest:45,lure:4,own:205,reach:235}
const mob=['hollow','beetle','ashmoth']
const lit=(g,b)=>b.until>g.t
export const mine={
 use(g,p,b){
  if(!b.id.startsWith('lamp'))return false
  if(lit(g,b))return g.note(p,'这盏灯还亮着')
  if(g.t<(b.cold||0))return g.note(p,'灯油还没渗上来 · '+Math.ceil(b.cold-g.t)+' 秒后能再点')
  g.channel(p,'点灯',.8,()=>{
   if(lit(g,b)||g.t<(b.cold||0))return
   b.lit=true;b.until=g.t+LAMP.burn;b.cold=b.until+LAMP.rest;b.lure=g.t+LAMP.lure;b.by=p.id
   g.fx('rise',b,{c:'#ffcf73',r:26,flash:.2});g.fx('nova',b,{c:'#ffcf73',r:70,flash:.2})
   if(!g.players.some(q=>q.lampTold===g))g.announce('灯亮了 · 有东西看见了光','','learn')
   p.lampTold=g
  })
 },
 tick(g){
  for(const b of g.points){
   if(!b.until)continue
   if(b.lure&&g.t>=b.lure){b.lure=0;drawn(g,b)}
   if(g.t>=b.until){b.lit=false;b.until=0;g.fx('smoke',b,{c:'#8a8396',r:18})}
  }
  // What came for the light goes back into the dark once nobody fights it.
  for(const v of g.mobs)if(v.drawn&&live(v)){
   if(v.aggro)v.bored=0
   else if(!lit(g,v.drawn)&&g.t>(v.bored||=g.t+12)){g.fx('smoke',v,{c:'#8a8396',r:18});g.cancel(v);v.gone=true}
  }
 },
 show(g,p,b){
  if(b.id.startsWith('lamp'))return {lit:lit(g,b),spent:g.t<(b.cold||0),marked:false}
 },
 /** Whether this hero can make somebody out. */
 sees(g,p,u){
  if(u.player||u.aggro===p.id||dst(u,p)<LAMP.own)return true
  return g.points.some(b=>lit(g,b)&&dst(b,u)<LAMP.reach)
 }
}
function drawn(g,b){
 const who=g.players.find(p=>p.id===b.by&&live(p)&&dst(p,b)<420)||g.players.find(p=>live(p)&&dst(p,b)<420)
 if(!who||g.mobs.some(v=>live(v)&&v.group===b.id))return
 const traits=['rage','ward','split','swift','burst','leech'],a=g.rng()*6.28
 for(let i=0;i<3;i++){
  const e=g.spawn(i?mob[Math.floor(g.rng()*mob.length)]:'lamplighter',step(b,a+(i-1)*.5,120+14*i),b.id)
  // The old lamplighter himself; he is tall enough without growing.
  if(!i){const s=e.scale;g.crown(e,g.rng()<.12?'hoard':traits[Math.floor(g.rng()*traits.length)]);e.scale=s*1.06}
  e.home=g.grid.nearest(b.x,b.y);e.aggro=who.id;e.drawn=b
  g.fx('smoke',e,{c:'#b48cff',r:24})
 }
}
mine.aim=(g,p,say)=>{
 const b=near(g,p,g.points.filter(b=>b.id.startsWith('lamp')&&g.t>=(b.cold||0)))
 return say('矿洞狩猎',b?'点亮矿灯看得更远，也会引来精英，掉落更好':'灯都用过了，等灯油渗上来再点',b||g.huntSpot(p))
}

const near=(g,p,list)=>[...list].sort((a,b)=>dst(a,p)-dst(b,p))[0]
const clock=s=>s>=60?Math.ceil(s/60)+' 分钟':Math.max(1,Math.ceil(s))+' 秒'
/** Somebody walks out of the dark at a place: one elite and its company. */
function comes(g,o,kinds,who,group,name){
 kinds.forEach((kind,i)=>{
  const e=g.spawn(kind,step(o,i*2.3+.4,i?26+5*i:0),group)
  if(!i){g.crown(e,pick(g,['rage','ward','swift','burst','leech']));if(name)e.name=name}
  if(who)e.aggro=who.id
  g.fx('smoke',e,{c:'#b9c4d8',r:22})
 })
}

/* 沉船底舱: two minutes of high water, then one of low. While it is low there
 * are planks to cross by and three crates to open; what the water brings back
 * comes with one stronger than the rest. */
export const TIDE={high:120,low:65}
const tideAt=g=>{const t=(g.t+TIDE.high-25)%(TIDE.high+TIDE.low);return t<TIDE.high?{low:false,left:TIDE.high-t}:{low:true,left:TIDE.high+TIDE.low-t}}
const wet=b=>/^(ford|sunk)/.test(b.id)
const tide={
 hidden:(g,p,b)=>wet(b)&&!tideAt(g).low,
 tick(g){
  const {low,left}=tideAt(g)
  if(low!==!!g.ebb){
   g.ebb=low
   if(low){for(const b of g.points)if(b.id.startsWith('sunk'))b.took=new Set();g.warned=false;g.announce('退潮了 · 露出了近路和木箱','','learn')}
   else if(g.players.length&&g.t>9){
    g.announce('涨潮了 · 水里有东西跟着上来了')
    const p=pick(g,here(g));if(p)comes(g,step(p,g.rng()*6.28,150),['sailor','ropesnake','sailor'],p,'tide')
   }
  }
  if(low&&left<12&&!g.warned){g.warned=true;g.announce('潮水快回来了 · 还有 12 秒')}
 },
 use(g,p,b){
  if(!wet(b))return false
  if(!tideAt(g).low)return
  if(b.to)return g.channel(p,'踩着木板过去',.5,()=>{const q=g.grid.nearest(...b.to);g.fx('smoke',p,{c:'#9fc4d8',r:18});p.x=q.x;p.y=q.y;p.route=null;g.fx('rise',p,{c:SKY,r:22})})
  if(b.took?.has(p.id))return g.note(p,'这只箱子已经开过了 · 下次退潮再来')
  if(foes(g,b,58))return g.note(p,'先打倒箱子旁边的怪')
  g.channel(p,'撬开木箱',1.1,()=>{if(!tideAt(g).low||b.took?.has(p.id))return;(b.took??=new Set()).add(p.id);g.windfall(p,b,'crate')})
 },
 show:(g,p,b)=>b.id.startsWith('sunk')?{spent:!!b.took?.has(p.id),marked:false}:b.id.startsWith('ford')?{marked:false,spent:false}:undefined,
 aim(g,p,say){
  const {low,left}=tideAt(g),b=low&&near(g,p,g.points.filter(b=>b.id.startsWith('sunk')&&!b.took?.has(p.id)))
  if(b)return say('退潮了','捡露出来的木箱 · 潮水 '+clock(left)+'后回来',b)
  return say('船舱狩猎',low?'潮水 '+clock(left)+'后回来':clock(left)+'后退潮，会露出近路和木箱',g.huntSpot(p))
 }
}

/* 鲸骨墓: every three minutes the whale sings, and everything that is not a
 * hero stands and listens. Whoever is still fighting then has a free hand. */
export const SONG={every:180,first:55,last:12,warn:6}
const song={
 tick(g){
  g.songAt??=g.t+SONG.first
  if(!g.sungWarn&&g.t>=g.songAt-SONG.warn){g.sungWarn=true;g.announce('骨头里嗡嗡地响 · 鲸要唱歌了')}
  if(g.t>=g.songAt){
   g.songAt+=SONG.every;g.sungWarn=false;g.singing=g.t+SONG.last
   if(g.players.length){g.announce('鲸在唱歌 · 所有怪物都停下来听','','title')
    for(const p of here(g))g.fx('nova',p,{c:PALE,r:150,flash:.25,shake:.6,personal:true,source:p.id})}
   for(const v of g.mobs)if(live(v)&&!v.dummy){g.cancel(v);const s=v.sig?SONG.last*.5:SONG.last;v.stun=g.t+s;v.attackAt=Math.max(v.attackAt,v.stun+.5);if(v.sigAt)v.sigAt=Math.max(v.sigAt,v.stun+2)}
  }
 },
 aim:(g,p,say)=>g.singing>g.t?say('鲸在唱歌','怪物都停住了，趁现在动手 · 还剩 '+Math.ceil(g.singing-g.t)+' 秒',g.huntSpot(p))
  :say('骨墓狩猎',clock((g.songAt||g.t)-g.t)+'后鲸会唱歌，那时怪物都会停住',g.huntSpot(p))
}

/* 冰下暗河: ice bears a fight for some eight seconds. Then it cracks under
 * whoever has not moved on, friend and foe alike. */
export const ICE={hold:8,room:64,crack:1.7,r:58}
const river={
 tick(g,dt){
  for(const p of g.players){
   if(p.bot&&!live(p)||!live(p)){p.ice=null;continue}
   const a=p.ice
   if(!a||a.g!==g||dst(a,p)>ICE.room){p.ice={g,...at(p),n:0};continue}
   if(g.mobs.some(v=>live(v)&&v.aggro&&dst(v,p)<150))a.n+=dt
   if(a.n<ICE.hold)continue
   p.ice=null
   const h={id:g.id(),source:0,start:g.t,end:g.t+ICE.crack,shape:'circle',...at(a),r:ICE.r,c:'#9fd8ff'}
   g.threats.push(h);if(!p.iceTold){p.iceTold=true;g.note(p,'脚下的冰要裂了 · 换个地方站')}
   g.after(ICE.crack,()=>{
    g.fx('nova',a,{c:'#bfe6ff',r:ICE.r,flash:.2,shake:.9});g.fx('break',a,{c:'#bfe6ff',r:ICE.r*.7})
    for(const q of here(g))if(inside(q,a,ICE.r))g.hurt(q,null,.16,{slow:1.6})
    for(const v of g.mobs)if(live(v)&&!v.dummy&&dst(v,a)<ICE.r){v.hp=Math.max(1,v.hp-v.mhp*(v.sig?.02:.1));v.stun=Math.max(v.stun||0,g.t+(v.sig?.6:1.6));v.flash=g.t+.1}
   })
  }
 },
 aim:(g,p,say)=>p.ice?.n>ICE.hold*.5?say('冰在响','换个地方站，裂开时怪物也会摔倒',g.huntSpot(p)):say('冰河狩猎','同一个地方打久了，冰会裂',g.huntSpot(p))
}

/* 修院地窖: an ultimate within hearing wakes a statue. */
export const STATUE={ear:230,rest:210}
const crypt={
 use(g,p,b){if(!b.id.startsWith('statue'))return false;g.note(p,g.t<(b.cold||0)?'石座是空的 · 它还没走回来':'它一动不动 · 在旁边放大招会惊醒它')},
 show:(g,p,b)=>b.id.startsWith('statue')?{spent:g.t<(b.cold||0),marked:false}:undefined,
 great(g,p){
  const b=near(g,p,g.points.filter(b=>b.id.startsWith('statue')&&g.t>=(b.cold||0)&&dst(b,p)<STATUE.ear))
  if(!b||p.bot)return
  b.cold=g.t+STATUE.rest
  g.after(.9,()=>{
   g.fx('nova',b,{c:'#c9d2e4',r:46,flash:.3,shake:1});g.announce('石像醒了')
   comes(g,b,['prior','scholar','scholar'],p,b.id,'醒来的石像')
   const e=g.mobs.find(v=>live(v)&&v.group===b.id&&v.elite);if(e)e.gift=2
  })
 },
 aim(g,p,say){
  const b=near(g,p,g.points.filter(b=>b.id.startsWith('statue')&&g.t>=(b.cold||0)))
  return say('地窖狩猎',b?'在石像旁边放大招会惊醒它，它掉得更好':'石像都醒过了，等它们走回石座',b||g.huntSpot(p))
 }
}

/* 埋城地下: five doors on each floor, and each day another one is open. Once a
 * day for each hero there is something behind it. */
const doorOf=g=>'door'+((dayOf(g.world.now())*7+g.z.id*3)%5+1)
const looked=(g,p)=>p.data.vaults?.[g.z.id]===dayOf(g.world.now())
const city={
 use(g,p,b){
  if(!b.id.startsWith('door'))return false
  if(b.id!==doorOf(g))return g.note(p,'门锁着 · 今天开的是另一扇')
  if(g.vault)return g.note(p,'门里的守卫还没倒下')
  if(looked(g,p))return g.note(p,'今天已经进过这间密室了 · 明天开另一扇')
  if(foes(g,b,70))return g.note(p,'先打倒门口的怪')
  g.channel(p,'推开门',1.3,()=>{
   if(g.vault)return
   g.vault={at:at(b),until:g.t+150,wave:1};g.announce('密室开了 · 有人守在里面')
   comes(g,b,['nightwatch','puppet','waterjar','puppet'],p,'vault','守密室的人')
  })
 },
 tick(g){
  const v=g.vault;if(!v||g.groupAlive('vault'))return g.t>v?.until&&clearVault(g)
  if(v.wave<2){v.wave=2;const p=near(g,v.at,here(g));if(p)comes(g,v.at,['nightwatch','sandcat','sandcat'],p,'vault','库房里的影子');return}
  for(const p of here(g))if(!p.bot&&dst(p,v.at)<300&&!looked(g,p)){(p.data.vaults??={})[g.z.id]=dayOf(g.world.now());g.windfall(p,v.at,'vault')}
  g.vault=null
 },
 show:(g,p,b)=>b.id.startsWith('door')?{name:b.id===doorOf(g)?'开着一条缝的门':'关着的门',spent:b.id!==doorOf(g)||looked(g,p),marked:false}:undefined,
 aim(g,p,say){
  if(g.vault)return say('密室','打倒守在里面的人',near(g,p,g.mobs.filter(v=>live(v)&&v.group==='vault')))
  if(!looked(g,p))return say('今天的密室','五扇门里有一扇开着，进去看看',g.point(doorOf(g)))
  return say('埋城狩猎','今天的密室看过了，明天开另一扇',g.huntSpot(p))
 }
}
function clearVault(g){for(const v of g.mobs)if(v.group==='vault'&&live(v)){g.cancel(v);v.gone=true}g.vault=null}

/* 沙漏地宫: the lowest floor opens by the clock, and its keeper is there once
 * for each time. */
const sands={
 tick(g){
  const now=g.world.now(),turn=hourTurn(now),open=hourLeft(now)>0
  if(open&&g.turn!==turn&&here(g).length){
   g.turn=turn;const king=g.z.packs.find(q=>q.id==='king87')
   if(!g.groupAlive('king87'))g.after(4,()=>{g.spawnPack(king)})
  }
  if(!open&&g.groupAlive('king87')&&!g.mobs.some(v=>live(v)&&v.group==='king87'&&v.aggro)){
   for(const v of g.mobs)if(v.group==='king87'&&live(v)){g.fx('smoke',v,{c:GOLD,r:24});v.gone=true}
   g.announce('沙漏翻过来了 · 倒沙的人走了')
  }
 },
 aim:(g,p,say)=>{
  const e=g.mobs.find(v=>live(v)&&v.group==='king87'&&v.chief)
  return e?say('击败 '+e.name,'门还开 '+clock(hourLeft(g.world.now())/1000),e):say('地宫狩猎','下次开门时，倒沙的人会回来',g.huntSpot(p))
 }
}
const upper={aim:(g,p,say)=>{const s=hourLeft(g.world.now())/1000;return s>0?say('下面的门开着','还开 '+clock(s)+' · 里面有首领',g.point('down')):say('地宫狩猎','上面的沙漏漏完，往下的门才开',g.huntSpot(p))}}

/* The night of the large fields has no rule of its own: only who is out. */
const night={aim:(g,p,say)=>say('长夜狩猎','天黑以后，出来的东西更凶，掉得也更好',g.huntSpot(p))}
export const deepPlays={71:mine,72:mine,73:mine,74:tide,75:tide,76:song,77:song,78:river,79:river,80:crypt,81:crypt,82:crypt,83:city,84:city,85:city,86:upper,87:sands,503:night,623:night,633:night}
