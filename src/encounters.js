import {wayLevel} from './wayside.js'
import {S,U,TWO,clamp,dir,dst,step,dungeons,soloRaid} from './core.js'
import {Combat,live,at,animate,closest,ray,unitsIn,inside,expose} from './combat.js'
import {focus,shoulder,retreat,credit} from './tactics.js'
import {level,MAX_LEVEL} from './loot.js'
import {bands,packLevels,levels} from './world.js'
import {TUNE} from './tune.js'
import {echoHp,echoLift} from './echo.js'
import {lawHp} from './decree.js'
import {answer,vow} from './moments.js'
import {affixes,handAt} from './signs.js'
import {burnTick} from './markcraft.js'
import {brood,spill,tickShade,beat,halfway} from './swarm.js'
import {weigh,verdict,bells,bear,headcount} from './court.js'

// name, model, size, health per recommended power, archetype, elite
export const beasts={
 moss:['苔团','moss',.77,1.75,'leap'],bee:['针尾铃蜂','wisp',1.06,1.8,'line'],
 soldier:['失声巡守','soldier',1.03,3.4,'slash'],hound:['暮林狼','hound',.95,2.35,'leap'],
 iron:['铁背蟹','crab',1.27,8.2,'rush','F01'],wind:['鸣风鹿','elk',1.28,10,'rush','F02'],
 moth:['织星蛾','moth',1.29,2.1,'heal'],mirror:['镜仆','mirror',1.14,3.55,'fan'],
 scribe:['影书吏','scribe',1.10,2.8,'line'],wing:['碎晶翼兽','wyrm.ice',.48,10,'fan','F04'],
 ray:['灯鳐','ray',.94,7.1,'arc','F03'],spike:['棘胆狼王','hound',1.45,6.6,'rush',true],
 thorn:['覆根领主','crab.root',1.51,12,'rush',true],librarian:['守书镜仆','scribe.glass',1.29,9.7,'arc',true],
 siren:['逆潮咏者','scribe.tide',1.44,11,'arc',true],anchor:['抛锚人','warden',.63,10,'rush',true],
 acolyte:['龙侍','acolyte',1.11,4.65,'slash'],drake:['蚀日幼龙','wyrm',.42,3.6,'fan'],
 devour:['吞火者','warden.brass',.69,14.6,'arc',true],sunwing:['暮翼','wyrm.night',.64,15.7,'fan',true],
 shade:['碎影','shard',1.02,.06,'nip'],dummy:['演武甲胄','soldier',1.05,999,'dummy'],double:['馆长的倒影','curator',.74,2.9,'line'],
 stag:['荆冠鹿王','stag',1.12,0,'boss'],curator:['无面馆长','curator',1.13,0,'boss'],
 warden:['守钟巨像','warden',1.15,0,'boss'],wyrm:['蚀日古龙','wyrm',1.03,0,'boss'],
 whale:['负钟巨鲸','whale',1.17,0,'boss'],watch:['无名更夫','watch',1.12,0,'boss'],
 // 坠星群岛, levels 21-30.
 shell:['潮壳蟹','crab',.86,3.5,'rush'],spark:['陨火虫','wisp',1.12,2,'line'],
 hollow:['没人穿的空矿服','suit',1.1,3.7,'slash'],lamplighter:['掌灯人','lamplighter',1.2,10,'beam',true],
 miner:['星矿工','soldier.mine',1.06,3.7,'slash'],shard:['晶脊狼','hound',1.02,2.6,'leap'],
 drowned:['溺钟人','scribe.wreck',1.12,3,'fan'],sailor:['泡胀的水手','scribe.wreck',1.12,3,'fan'],tally:['点货的','tally',1.16,10,'crate',true],echoes:['昨日之影','soldier.echo',1.08,3.6,'slash'],
 lantern:['引灯蛾','moth',1.34,2.3,'heal'],skiff:['云鳐','ray',.72,3.3,'arc'],
 crystal:['晶壳巨蟹','crab',1.5,9.5,'rush',true],dial:['铜晷守卫','warden.brass',.66,11,'rush',true],
 // Under the large fields every cave keeps its own (creatures.js, kings.js).
 ropesnake:['缆绳蛇','ropesnake',1,2.5,'line'],jelly:['灯笼水母','jelly',1,2.3,'heal'],
 beetle:['晶甲虫','beetle',1,2.7,'leap'],ashmoth:['吃灯油的灰蛾','ashmoth',1,2.3,'heal'],
 blindfish:['骨缝里的盲鱼','blindfish',1,2.4,'leap'],hermit:['抱骨头的寄居蟹','hermit',1,3.7,'rush'],
 lampfish:['送葬的灯鱼','lampfish',1,3.2,'arc'],carver:['刻名人','carver',1.18,10.3,'slips',true],
 otter:['冰水獭','otter',1,2.7,'rush'],drownling:['提着冰灯的溺水人','drownling',1.08,3.3,'fan'],
 icepin:['冰针虫','icepin',1,2.4,'line'],icecutter:['凿冰人','icecutter',1.2,10.8,'fork',true],
 candle:['没吹灭的烛人','candle',1,3,'slash'],copyhand:['抄经的手','copyhand',1,2.6,'line'],
 scholar:['石化的读书人','scholar',1.08,3.8,'slash'],prior:['查夜的师父','prior',1.24,11,'gaze',true],
 puppet:['没散场的戏偶','puppet',1,3,'slash'],waterjar:['卖水的陶罐','waterjar',1,3.6,'rush'],
 sandcat:['沙猫','sandcat',1,2.7,'leap'],nightwatch:['收摊的更夫','nightwatch',1.2,11.2,'gong',true],
 backward:['倒着走的影子','backward',1.08,3.5,'slash'],scorpion:['沙漏蝎','scorpion',1,3.8,'line'],
 hourman:['量时辰的铜人','hourman',1.1,4,'fan'],mender:['补沙人','mender',1.2,11.6,'pour',true],
 // Only after dark, on the large fields.
 ember:['掉下来没灭的星','ember',1,2.8,'rush'],snowman:['替人守夜的雪人','snowman',1,3.9,'arc'],camel:['点灯的骆驼骨架','camel',1,5,'arc'],
 golden:['金色来客','golden',1,2.7,'leap'],
 keeper:['第八守钟人','keeper',1.12,0,'boss'],jar:['空时钟罩','jar',1,1,'slash'],
 upstream:['逆流幼龙','wyrm.ice',.5,9.5,'fan',true],verger:['守名人','scribe.vigil',1.4,10.5,'arc',true],
 // 七人庭.
 juror:['陪审影','scribe.seal',1.06,3.2,'line'],gavel:['执槌卫','warden.night',.64,11,'rush',true],judge:['判钟人','judge',1.12,0,'boss'],
 // 霜钟雪岭, 31-35. A model after the dot is the same shape in another coat.
 snowmoss:['雪苔团','moss.rime',.8,1.9,'leap'],frostwolf:['霜狼','hound.ice',1.04,2.7,'leap'],
 snowmoth:['雪蛾','moth.rime',1.32,2.3,'heal'],frozen:['冻住的旅人','soldier.ice',1.08,3.7,'slash'],
 hanger:['挂钟人','scribe.rime',1.12,3.1,'line'],icecrab:['冰壳蟹','crab.ice',.9,3.7,'rush'],
 burier:['雪葬守卫','warden.ice',.66,11,'rush',true],icelk:['冰脊鹿','elk.ice',1.3,10.5,'rush',true],
 patron:['没退房的影子','soldier.night',1.06,3.5,'slash'],mourner:['送葬人','scribe.ice',1.14,3.3,'fan'],
 host:['雪夜掌柜','host',1.12,0,'boss'],mute:['哑钟守','mute',1.12,0,'boss'],
 // 沉日沙海, 36-40.
 sandmoss:['沙苔团','moss.sand',.8,1.9,'leap'],fennec:['沙狐','hound.brass',.98,2.7,'leap'],
 goldbug:['金沙虫','wisp.brass',1.12,2.1,'line'],sander:['守沙人','soldier.sand',1.1,3.9,'slash'],
 buyer:['买钟人','scribe.night',1.12,3.2,'fan'],brasscrab:['铜壳蟹','crab.brass',.92,3.9,'rush'],
 sandray:['沙鳐','ray.sand',.8,3.5,'arc'],dunelk:['沙脊鹿','elk.sand',1.3,10.8,'rush',true],
 hourguard:['沙漏守卫','warden.brass',.68,11.4,'rush',true],hawker:['吆喝的影子','soldier.bazaar',1.08,3.6,'slash'],
 peddler:['收钟人','buyer',1.12,0,'boss'],sandman:['沙时守','sands',1.12,0,'boss'],
 // 收钟人's two stand-ins: the same robe, no bells on the back.
 standin:['收钟人','bare',1.12,4,'line'],hood:['兜帽买主','bare',1.02,1,'slash']
}
const auras=['#ffc37f','#9be0ff','#cb9dff','#f4785d']
const red='#f26041',blue='#78d4fa',green='#80ebbb',amber='#ffb166'
export const disk=(o,r,extra={})=>({shape:'circle',...at(o),r,...extra})
export const bar=(o,to,r,extra={})=>({shape:'line',...at(o),to:at(to),r,...extra})
export const fan=(o,to,r,angle,extra={})=>({shape:'cone',...at(o),a:dir(o,to),r,angle,...extra})
export const ring=(o,r,inner,extra={})=>({shape:'ring',...at(o),r,inner,...extra})
const act=(m,sec)=>m.attackAt=sec
const traits=['rage','ward','split','swift','burst','leech']
const originNames={4:'stag',6:'curator',3:'warden',7:'wyrm',5:'whale',43:'watch',47:'keeper',51:'judge',56:'host',60:'mute',63:'peddler',67:'sandman'}
/** A cave's own people answer its master. */
const native={73:{iron:'lamplighter'},75:{acolyte:'sailor'},77:{acolyte:'lampfish',drake:'blindfish'},79:{hound:'otter'},85:{spike:'nightwatch',drake:'sandcat'},87:{spike:'mender',drake:'scorpion'}}
/** How a strike is drawn when its style has no picture of its own. */
const drawn={fork:'beam',pour:'beam',gong:'crate',slips:'fan',gaze:'fan'}
const near={rush:89,fan:58,beam:96,leap:44,fork:90,pour:92,slips:64,gaze:70,gong:46}
const tolls=['一','二','三','四','五','六','七','八','九','十','十一','十二','十三']

/** Field bosses: a signature skill on its own clock, help called at health
 * thresholds, and (钟楼守望者) a faster clock once badly hurt. */
export const fieldBoss={
 saw:{first:3,cd:9,calls:[[.5,['hound','hound']]]},
 echo:{first:4,cd:11,calls:[[.45,['iron']]]},
 sand:{first:3.5,cd:10,calls:[[.5,['spike','drake']]]},
 past:{first:2.5,cd:8,calls:[]},
 toll:{first:3,cd:8,calls:[[.6,['acolyte','drake']],[.3,['acolyte','acolyte']]],rage:.3},
 ballast:{first:3,cd:8,calls:[[.6,['acolyte','acolyte']]],rage:.3},
 breach:{first:3,cd:8.5,calls:[[.5,['hound','hound']]],rage:.3}
}
/** Who answers a field boss's call out on the newer maps. */
const help={40:{hound:'miner',iron:'dial',spike:'crystal',drake:'skiff',acolyte:'echoes'},
 52:{hound:'frostwolf',iron:'burier',spike:'icelk',drake:'snowmoth',acolyte:'frozen'},53:{hound:'fennec',iron:'hourguard',spike:'dunelk',drake:'sandray',acolyte:'sander'}}
export {affixes}
export class Encounters extends Combat {
 spawn(kind,spot,group,scale=1){
  const [name,model,size,hp,style,elite]=beasts[kind]
  const loc=this.grid.nearest(spot.x,spot.y)
  const count=this.z.party?Math.max(this.size,TUNE.raidMin):1
  const lv=this.mobLevel(group)
  // Out in the open, toughness follows the foe's level; dungeons keep theirs.
  const ref=bands[this.z.id]?44+3.2*lv:({20:64,9:67,21:68,4:69,22:90,10:94,23:95,6:97})[this.z.id]||124
  const high=this.z.dungeon&&!this.z.party&&this.high
  const adjusted=(high?122:ref)*(1+TUNE.perHero*(count-1))
  // Raid approach floors are meant to be a long, shared grind.
  const z=this.z
  const grind=(z.sweep&&z.party?1.4:1)*(!z.dungeon?TUNE.fieldHp:z.party?TUNE.raidTrash:TUNE.soloTrash)
  const mhp=Math.max(1,Math.round(hp*adjusted*scale*grind*this.swell(lv)*(this.burden||1)*lawHp(this.law)))
  const tough=elite?35:0
  const v={id:this.id(),foe:true,lv,name,group,model,kind,style,elite:!!elite,scale:size,
   ...loc,a:this.rng()*6.28,radius:elite?11:kind==='moss'?5:7,scene:this,
   home:loc,mhp,hp:mhp,mtough:tough,tough,dummy:style==='dummy',speed:0,
   attackAt:this.t+1.05,step:0,aggro:0,tags:new Map(),threat:new Map(),marks:new Map(),breakUsers:new Map()}
  this.mobs.push(v)
  // 点将: every fifth ordinary foe comes as a champion.
  if(this.law==='picked'&&!elite&&group!=='chief'&&(this.muster=(this.muster||0)+1)%5===0){this.crown(v,['rage','ward','swift','leech'][Math.floor(this.rng()*4)],.8);v.picked=true}
  return v
 }
 /** 连坐: a blow on one is felt by whoever stands closest to it. */
 sharePain(p,v,amount){
  let o=null,near=62
  for(const q of this.mobs)if(q!==v&&live(q)&&!q.dummy&&!q.shard&&!(q.invuln>this.t)&&dst(q,v)<near){near=dst(q,v);o=q}
  if(!o)return
  const n=amount*.3*(o.shell>this.t?.48:1);o.hp-=n;o.flash=this.t+.095;o.lastHit=this.t
  credit(o,p,n,this.t);o.tags.set(p.id,this.t);this.lend(p)
  this.fx('beam',v,{to:at(o),c:'#c9a4ff',source:p.id})
  if(o.hp<=0){o.hp=0;if(!o.dead)this.kill(o,p)}
 }
 /** 碎响: what falls bursts, and takes its friends along. */
 shatter(e,p){
  const h={id:this.id(),source:e.id,start:this.t,end:this.t+.9,c:red,...disk(e,38)}
  this.threats.push(h)
  this.after(.9,()=>{
   this.harmful(e,[h],.06)
   for(const v of [...this.mobs])if(v!==e&&live(v)&&!v.dummy&&!(v.invuln>this.t)&&dst(v,e)<44&&p?.stat){
    const n=v.mhp*(v.boss?.01:v.elite?.08:.3);v.hp-=n;v.flash=this.t+.095;credit(v,p,n,this.t);v.tags.set(p.id,this.t);this.lend(p)
    this.fx('number',v,{text:String(Math.round(n)),who:v.id,c:'#ffc766',source:p.id})
    if(v.hp<=0){v.hp=0;if(!v.dead)this.kill(v,p)}
   }
  })
 }
 /** 共鸣 lifts foes to the heroes' level and past it. */
 swell(lv){return this.play?.swell?this.play.swell(this,lv):this.run?.week?echoLift(this.z.region,lv):this.echo?echoHp(this.echo)*echoLift(this.z.region,lv):1}
 /** From the third step on an ordinary foe bursts when it falls. */
 ember(e){
  const h={id:this.id(),source:e.id,start:this.t,end:this.t+1.1,c:red,...disk(e,26)}
  this.threats.push(h);this.after(1.1,()=>this.harmful(e,[h],.07))
 }
 /** Light seeds each hero may carry in the 蚀日古龙 fight. Three altars
  * need about four seeds between them, so small parties carry more each. */
 seedCap(){return this.z.party?Math.max(1,Math.ceil(4/Math.max(1,this.players.length))):1}
 /** A pack has its own level; event waves match the strongest hero there. */
 mobLevel(group){
  if(group==='surge'&&this.surge)return this.surge.lv
  if(group==='guest'&&this.guest)return this.guest.lv
  const road=wayLevel(this,group);if(road)return road
  const z=this.z,top=Math.max(1,...this.players.filter(p=>!p.bot).map(p=>p.stat?.lv||1))
  if(bands[z.id])return packLevels(z)[group]??clamp(top,...bands[z.id])
  if(z.dungeon)return clamp(top,z.minLevel??levels[z.region],MAX_LEVEL)
  return 1
 }
 spawnPack(g){
  for(let i=0;i<g.enemies.length;i++){
   let spot=i?step(g,i*2.38+g.x*.027,19+6*i):g
   // Raid lieutenants keep their own, gentler multiplier: they already hit
   // hard, and a long duel with one wears a party down.
   const chief=!i&&g.chief?g.chief.hp*(this.z.party?TUNE.raidChief/TUNE.raidTrash:1):1
   const e=this.spawn(g.enemies[i],spot,g.id,chief)
   // A floor's lieutenant: a named, much tougher elite that guards the way on.
   if(!i&&g.chief)Object.assign(e,{name:g.chief.name,chief:true,elite:true,scale:e.scale*1.3,radius:14,mtough:70,tough:70},g.chief.body&&{model:g.chief.body,scale:g.held?1.24:1.12})
   if(!i)this.rollChampion(g,e)
   if(!i&&e.affix!=='hoard')e.nest=brood(this,g)
   // Out in the open a chief is a field boss with a signature skill.
   if(!i&&g.chief?.skill&&!this.z.dungeon&&fieldBoss[g.chief.skill]){
    e.sig=g.chief.skill;e.sigAt=this.t+fieldBoss[e.sig].first;e.calls=fieldBoss[e.sig].calls.map(c=>[...c])
    e.base=e.mhp;e.crowd=1
    this.announce(e.name+' 出现了','','info')
   }
  }
 }
 /** Turns an ordinary foe into a champion with the given trait. */
 crown(e,affix,more=1){
  const a=affixes[affix]
  e.affix=affix;e.name=a.name+'·'+e.name;e.elite=true;e.scale*=1.28;e.radius=11
  e.mhp=e.hp=Math.round(e.mhp*a.hp/beasts[e.kind][3]*more);e.mtough=e.tough=35
  e.wardAt=this.t+3
  return e
 }
 /** Rolled each time a pack of the open field fills up again. */
 rollChampion(g,e){
  if(this.z.dungeon||!bands[this.z.id]||g.chief||(e.lv||1)<TUNE.champFrom||g.enemies.some(k=>beasts[k][5]))return
  const r=this.rng()
  if(r<TUNE.hoard)this.crown(e,'hoard')
  else if(r<TUNE.hoard+TUNE.champ)this.crown(e,traits[Math.floor(this.rng()*traits.length)])
 }
 /** What a champion's trait does while it fights; true when it took the turn. */
 trait(e,target,dt){
  const t=this.t
  if(e.affix==='ward'&&t>=e.wardAt){
   e.wardAt=t+9;e.shell=t+3;this.fx('number',e,{text:'护盾',style:'word',c:affixes.ward.c})
  }
  if(e.affix==='rage'&&!e.mad&&e.hp<e.mhp*.5){
   e.mad=true;this.fx('nova',e,{c:red,r:28,flash:.2});this.fx('number',e,{text:'狂暴',style:'word',c:affixes.rage.c})
  }
  if(e.affix!=='hoard')return false
  // Straight away from the hunter, or along whatever is in the way.
  const from=dir(target,e)
  for(const turn of [0,.6,-.6,1.2,-1.2,1.9,-1.9]){
   const to=step(e,from+turn,46)
   if(this.grid.clear(e,to)&&dst(to,e.home)<225){this.chase(e,to,45*(e.slowUntil>t?1-e.slow:1),dt);return true}
  }
  e.speed=0;return true
 }
 /** A champion's last word, before its pack is counted as beaten. */
 lastWord(e){
  if(e.affix==='split')for(const s of [-1,1]){
   const v=this.spawn(e.kind,step(e,e.a+s*1.57,14),e.group,.45)
   v.lv=e.lv;v.scale*=.8;v.aggro=e.aggro;this.fx('smoke',v,{c:affixes.split.c,r:16})
  }
  if(e.affix==='burst'){
   const h={id:this.id(),source:e.id,start:this.t,end:this.t+1.2,c:red,...disk(e,36)}
   this.threats.push(h)
   this.after(1.2,()=>this.harmful(e,[h],.16))
  }
 }
 addWave(spot,kinds,group='adds'){
  for(let i=0;i<kinds.length;i++){
   let e=this.spawn(kinds[i],step(spot,i*2.27+1.8,25),group,.78)
   e.aggro=closest(this.players,e)?.id
   this.fx('smoke',e,{c:amber,r:24})
  }
 }
 cancel(e){
  if(!e)return
  this.threats=this.threats.filter(h=>h.source!==e.id)
  e.cast=null;e.pose='';e.animEnd=0;e.chain=null;e.openUntil=0
 }
 // Only hazards resolved with expose() get a personal clearance outline.
 // Summons, friendly heals and mechanics that ask players to stack use wind.
 strikeWind(e,duration,name,interrupt,marks,resolve,wait){
  for(const h of marks)h.cue=h.cue||h.shape
  this.wind(e,duration,name,interrupt,marks,resolve,wait)
 }
 /** The telegraph and the server collision shape are the same object. */
 wind(e,duration,name,interrupt,marks,resolve,wait=1.35){
  if(!live(e)||e.stagger>this.t)return
  e.speed=0
  if(e.affix==='swift')wait*=.65
  if(e.mad){duration*=.82;wait*=.55}
  if(e.boss&&(this.echo>=6||this.law==='rash')){duration*=.9;wait*=.7}
  if(this.law==='hurry'){duration*=.92;wait*=.78}
  const t=this.t,until=t+duration
  const refs=marks.map(h=>({
    id:this.id(),source:e.id,start:t,end:until,c:interrupt?blue:red,...h
  }))
  this.threats.push(...refs)
  animate(e,'wind',this.t,duration)
  const cast=e.cast={name,blue:interrupt,refs,from:this.t,end:until}
  this.after(duration,()=>{
   if(e.cast!==cast||!live(e))return
   this.cancel(e);e.swing={name,at:this.t}
   animate(e,'slam',this.t,.43)
   act(e,this.t+wait)
   resolve(refs)
   if(cast.lead&&live(e)&&!e.cast&&!(e.stagger>this.t)){
    e.chain={target:cast.lead,until:e.attackAt+1.2}
   }
  },e)
 }
 tickCast(e){
  for(const h of e.cast.refs){
   if(h.hand){this.sweepHand(e,h);continue}
   if(h.pan||h.share)headcount(this,h)
   if(!h.follow||this.t>=h.freeze)continue
   let p=this.players.find(q=>q.id===h.follow&&live(q))
   if(!p){
    p=closest(this.players,e)
    if(!p)continue
    h.follow=p.id
   }
   if(h.shape==='line'){h.to=step(h,dir(h,p),h.length);e.a=dir(e,p)}
   else Object.assign(h,at(p))
  }
 }
 harmful(e,marks,n,props={}){
  for(const h of marks){
   // Ordinary foes tag the strike with their style so it is drawn as theirs.
   const mob=!e.boss&&!e.dummy&&e.style?h.impact||(e.style==='heal'?'line':drawn[e.style]||e.style):undefined
   this.fx(h.shape==='line'?'wave':h.shape==='cone'?'slash':'burst',h,{c:h.c||red,r:h.r,a:h.cue==='leap'?dir(e,h):h.a,angle:h.angle,to:h.to,mob,flash:e.boss?.27:.12,shake:e.boss?.5:.08})
  }
  for(const p of this.allies())if(live(p)&&marks.some(h=>expose(p,h))){
   const had=p.hp
   this.hurt(p,e,n,props)
   if(e.affix==='leech'&&live(e)&&p.hp<had&&e.hp<e.mhp){
    e.hp=Math.min(e.mhp,e.hp+e.mhp*.05);this.fx('beam',p,{c:affixes.leech.c,to:at(e)});this.fx('number',e,{text:'吸血',style:'word',c:affixes.leech.c})
   }
  }
 }
 tickMob(e,dt){
  if(!live(e))return
  if(e.burn){burnTick(this,e);if(!live(e))return}
  if(e.jar){this.tickJar(e);return}
  if(e.dash){this.slide(e,dt);return}
  if(e.stagger>this.t||e.stun>this.t){e.speed=0;return}
  if(e.stagger){e.stagger=0;e.tough=e.mtough;e.attackAt=this.t+.55}
  if(e.shard){tickShade(this,e,dt);return}
  if(e.cast){this.tickCast(e);return}
  if(e.dummy){
   if(e.aggro&&this.t>=e.attackAt){
    this.strikeWind(e,2,'演武 · 可打断',true,[disk(e,39)],h=>this.harmful(e,h,0),3)
   }
   e.speed=0;return
  }
  if(e.prey&&!(e.tauntEnd>this.t)&&this.play?.hunt?.(this,e,dt))return
  const friends=this.allies()
  let target
  if(e.tauntEnd>this.t&&!e.boss)target=friends.find(u=>u.id===e.taunt&&live(u))
  if(!target){
   const previous=this.players.find(p=>p.id===e.aggro&&live(p))
   if(e.boss)target=focus(this,e,previous,live)
   else if(previous&&(e.free||dst(e,previous)<248&&dst(e,e.home)<238)){
    target=this.players.length>1&&!this.play&&!e.sig?focus(this,e,previous,live):previous
   }
   if(!target&&e.free)target=closest(this.players,e,Infinity)
   if(!target&&dst(e,e.home)<213){
    target=closest(this.players,e,e.elite?91:77,u=>this.grid.clear(e,u))
   }
  }
  if(!target){
   if(e.aggro){
    this.clearTactics(e)
    e.threat.clear()
   }
   e.aggro=0;e.speed=0
   if(!e.boss){
    if(dst(e,e.home)>4)this.chase(e,e.home,36,dt,3.5)
    if(e.sig&&this.t-(e.lastHit||0)>12)this.calmDown(e)
    if(this.t-(e.lastHit||0)>12)e.hp=Math.min(e.mhp,e.hp+e.mhp*.12*dt)
   }
   return
  }
  if(!e.aggro&&!e.boss){
   e.attackAt=Math.max(e.attackAt,this.t+.45)
   for(const m of this.mobs)if(m.group===e.group&&!m.aggro&&!m.dummy&&live(m)&&dst(e,m)<105)m.aggro=target.id
  }
  if(e.aggro!==target.id){
   e.lane=null;e.retreat=null;e.chain=null
  }
  e.aggro=target.id
  if(e.nest)spill(this,e,target)
  if(!e.boss&&target.player)e.tags.set(target.id,this.t)
  if(e.boss){
   if(!e.turned&&e.hp<e.mhp*.5&&!e.cast)halfway(this,e,target)
   this.bossTurn(e,target,dt);return
  }
  if(e.sig&&this.signature(e,target))return
  if(e.affix&&this.trait(e,target,dt))return
  if(e.openUntil>this.t){e.speed=0;return}
  const isRanged=['arc','heal','line'].includes(e.style)
  const harm=e.elite?.114:this.z.id===1?.038:this.z.party?.066:.054
  const distance=dst(e,target),reach=isRanged?119:near[e.style]||28
  const slow=(e.slowUntil>this.t?1-e.slow:1)*(e.affix==='swift'?1.45:1)
  if(!this.z.dungeon&&this.habit(e,target,distance,harm,dt))return
  const ready=this.t>=e.attackAt
  const approach=distance>reach+(isRanged?5:0)||!this.grid.clear(e,target)
  const speed=(e.style==='leap'?42:e.elite?36:31)*slow
  if(!this.play&&!e.sig&&!(e.tauntEnd>this.t)){
   if(isRanged&&this.z.dungeon&&!ready&&this.kite(e,target,distance,dt,slow))return
   // The acolytes carrying light seeds must come directly from the altar.
   // Flanking here would drag the objective away from the return footprint.
   const bearer=this.z.id===7&&e.group==='adds'&&e.kind==='acolyte'
   if(!isRanged&&!bearer&&(approach||!ready)){
    const q=shoulder(this,e,target,distance,reach)
    if(q&&dst(q,e)>1.5){
     this.chase(e,q,speed,dt,1)
     return
    }
   }
  }
  if(approach){
   this.chase(e,target,speed,dt,11)
   return
  }
  e.speed=0
  if(!ready)return
  const a=e.a=dir(e,target),s=e.step++
  if(e.chain?.target===target.id&&e.chain.until>=this.t&&!(e.tauntEnd>this.t)){
   this.followUp(e,target,harm)
   return
  }
  e.chain=null
  if(e.style==='heal'&&s%2===0){
   const pal=unitsIn(this.mobs,e,113).filter(q=>q!==e&&!q.boss&&q.hp<q.mhp*.84).sort((x,y)=>x.hp/x.mhp-y.hp/y.mhp)[0]
   if(pal){
    this.wind(e,1.6,'星蛾缝合',true,[disk(pal,23,{heal:true})],()=>{
     pal.hp=Math.min(pal.mhp,pal.hp+pal.mhp*.21)
     this.fx('beam',e,{c:green,to:at(pal)})
    },2.8);return
   }
  }
  if(e.style==='line'||e.style==='heal'){
   this.strikeWind(e,1.02,'针雨',false,[bar(e,step(e,a,Math.max(128,distance+28)),8)],h=>this.harmful(e,h,harm*1.22),1.8+this.rng()*.65)
  }else if(e.style==='rush'){
   const to=step(e,a,Math.min(distance+50,131))
   if(s%2===0&&(e.kind==='iron'||e.kind==='thorn'))e.shell=this.t+1.14
   this.strikeWind(e,1.39,'蓄势冲撞',false,[bar(e,to,16,{cue:'rush'})],h=>{
    this.harmful(e,h,harm*1.35,{physical:true,stun:e.elite?.6:.35})
    const loc=at(e),dist=dst(e,to)
    this.grid.move(loc,to.x-e.x,to.y-e.y,false)
    const crash=dst(loc,to)>6
    this.impel(e,loc,dist,.38,.06)
    this.after(.395,()=>{
     if(e.kind==='thorn'&&this.point('root')&&ray(this.point('root'),h[0],to)<33)this.openRoot()
     if(crash)this.fracture(null,e,3)
    },e)
   },2.1)
  }else if(e.style==='fan'){
   this.strikeWind(e,1.16,'碎晶扇浪',s%2===0,[fan(e,target,73,.87)],h=>this.harmful(e,h,harm*1.32),1.7)
  }else if(e.style==='crate'){
   // Close in beside him the crate goes over your head.
   this.strikeWind(e,1.4,'砸箱',false,[ring(e,62,19)],h=>this.harmful(e,h,harm*1.35,{physical:true,stun:.5}),2.2)
  }else if(e.style==='beam'){
   // The lamp goes down and its light runs straight out along the floor.
   this.strikeWind(e,1.5,'按灯',false,[bar(e,step(e,a,Math.max(140,distance+30)),12)],h=>this.harmful(e,h,harm*1.35,{slow:1}),2.2)
  }else if(e.style==='fork'){
   // 凿冰人: one blow, and the ice opens three ways from it.
   this.strikeWind(e,1.5,'凿冰',false,[-.5,0,.5].map(q=>bar(e,step(e,a+q,Math.max(128,distance+24)),10)),h=>this.harmful(e,h,harm*1.35,{physical:true,slow:1}),2.2)
  }else if(e.style==='pour'){
   // 补沙人 tips the hopper; what has run out lies in the way for a while.
   const to=step(e,a,Math.max(138,distance+28))
   this.strikeWind(e,1.5,'倒沙',false,[bar(e,to,13)],h=>{
    this.harmful(e,h,harm*1.3,{slow:1.2})
    const lie={id:this.id(),source:e.id,start:this.t,end:this.t+2.6,c:amber,...bar(e,to,13)}
    this.threats.push(lie);this.after(2.6,()=>this.harmful(e,[lie],harm*.9,{slow:1.4}),e)
   },2.4)
  }else if(e.style==='slips'){
   this.strikeWind(e,1.45,'插骨片',s%2===0,[fan(e,target,92,1.15)],h=>this.harmful(e,h,harm*1.4,{physical:true}),2.1)
  }else if(e.style==='gaze'){
   // 查夜的师父 opens the lamp: get behind him.
   this.strikeWind(e,1.65,'开灯查夜',true,[fan(e,target,112,1.9)],h=>this.harmful(e,h,harm*1.45,{slow:1.4}),2.3)
  }else if(e.style==='gong'){
   // Right beside the gong it is quiet.
   this.strikeWind(e,1.5,'收摊锣',false,[ring(e,78,24)],h=>this.harmful(e,h,harm*1.35,{stun:.5}),2.2)
  }else if(e.style==='arc'){
   this.strikeWind(e,1.45,'坠星',true,[disk(target,30,{cue:'arc'})],h=>this.harmful(e,h,harm*1.35,{slow:1}),2.25)
  }else if(e.style==='leap'){
   const where=at(target)
   this.strikeWind(e,.79,'飞扑',false,[disk(where,19,{cue:'leap'})],h=>{
    this.impel(e,where,57,.22,.44);this.harmful(e,h,harm,{physical:true,slow:1.3})
   },1.55+this.rng()*.5)
  }else{
   this.strikeWind(e,.72,'劈击',false,[fan(e,target,37,1.175)],h=>this.harmful(e,h,harm*1.1,{physical:true}),1.6)
  }
  // Only arm the second swing once the first has actually resolved.
  // Exclude scripted encounters, world signatures and root-breaking charges.
  if(e.cast&&this.z.dungeon&&!this.play&&e.elite&&s%4===0&&e.kind!=='thorn'&&
    ['rush','fan','arc','slash'].includes(e.style))e.cast.lead=target.id
 }
 clearTactics(e){
  e.reconsider=0;e.lane=null;e.retreat=null;e.kiteAt=0;e.chain=null;e.openUntil=0
 }
 kite(e,target,d,dt,slow){
  const t=this.t
  if(e.retreat&&(t>=e.retreat.end||d>=80||dst(e,e.retreat.to)<1||
      dst(e.retreat.to,target)<=d||!this.grid.clear(e,e.retreat.to)||!this.grid.clear(e.retreat.to,target)))e.retreat=null
  if(!e.retreat&&d<48&&!(e.kiteAt>t)&&this.grid.clear(e,target)){
   const to=retreat(this,e,target)
   e.kiteAt=t+(to?3.5:.55)
   if(to){
    e.retreat={to,end:t+.8}
    this.fx('number',e,{text:'后撤',style:'word',c:blue})
   }
  }
  if(!e.retreat)return false
  this.chase(e,e.retreat.to,40*slow,dt)
  return true
 }
 followUp(e,target,harm){
  e.chain=null
  // Spend the next regular attack, keeping its wind-up, damage and cooldown.
  // The punish window is part of recovery. Canceling the cast clears the pair.
  const rush=e.style==='rush',arc=e.style==='arc',sweep=e.style==='fan'
  const duration=rush?1.39:arc?1.45:sweep?1.16:.72
  const wait=rush?2.1:arc?2.25:sweep?1.7:1.6
  const mark=arc||sweep?bar(e,step(e,e.a,arc?145:89),arc?16:13):fan(e,target,rush?96:42,rush?.89:1.32)
  mark.impact=mark.shape==='line'?'line':'slash'
  const props=rush?{physical:true,stun:.6}:arc?{slow:1}:sweep?{}:{physical:true}
  this.strikeWind(e,duration,arc||sweep?'追击 · 贯穿':'追击 · 回斩',arc,[mark],h=>{
   this.harmful(e,h,harm*(sweep?1.32:rush||arc?1.35:1.1),props)
   if(!live(e)||e.stagger>this.t)return
   e.openUntil=Math.min(this.t+1.35,e.attackAt)
   this.fx('number',e,{text:'破绽 · 削韧增强',style:'word',who:e.id,c:amber})
  },wait)
 }
 /** Open-field habits; true when the foe spent its turn on one.
  * Beasts break off once when badly hurt and howl for the pack, ranged foes
  * step back from a hero who closes in, soldiers lunge across a gap, and
  * dragon acolytes call a whelp once when hurt (can be broken off). */
 habit(e,target,d,harm,dt){
  const t=this.t,away=()=>step(e,dir(target,e),60)
  if(e.fleeUntil>t){this.chase(e,away(),44,dt);return true}
  if(!e.fled&&(e.kind==='hound'||e.kind==='moss')&&e.hp<e.mhp*.25){
   e.fled=true;e.fleeUntil=t+2;this.cancel(e)
   this.fx('number',e,{text:'逃跑',style:'word',c:amber})
   for(const m of this.mobs)if(m!==e&&live(m)&&!m.boss&&!m.aggro&&!m.dummy&&dst(m,e)<220)m.aggro=target.id
   return true
  }
  if(['line','heal','arc'].includes(e.style)&&!(e.tauntEnd>t)&&
     this.kite(e,target,d,dt,e.slowUntil>t?1-e.slow:1))return true
  if(e.kind==='acolyte'&&!e.summoned&&e.hp<e.mhp*.6&&t>=e.attackAt){
   e.summoned=true
   this.wind(e,1.3,'召唤幼龙 · 可打断',true,[disk(e,22)],()=>this.addWave(e,['drake'],e.group),1.2)
   return true
  }
  if(e.style==='slash'&&d>70&&d<170&&t>=e.attackAt&&!(e.chargeAt>t)&&this.grid.clear(e,target)){
   e.chargeAt=t+6
   const to=step(e,dir(e,target),Math.min(d-14,150))
   this.strikeWind(e,.75,'突进',false,[bar(e,to,12)],h=>{
    const loc=at(e);this.grid.move(loc,to.x-e.x,to.y-e.y,false)
    this.impel(e,loc,dst(e,loc),.24);this.harmful(e,h,harm*1.2,{physical:true})
   },1.2)
   return true
  }
  return false
 }
 /** A field boss left alone forgets the fight: the next hero to come meets
  * it at its own health, not at the health a whole party gave it. */
 calmDown(e){
  if(e.crowd===1&&!e.rage&&!e.calls.some(c=>c.done))return
  const share=e.hp/e.mhp
  e.mhp=e.base;e.hp=e.base*share;e.crowd=1;e.rage=false;e.tags.clear();e.threat.clear()
  e.calls=fieldBoss[e.sig].calls.map(c=>[...c])
  for(const m of this.mobs)if(m.calledBy===e.id&&!m.aggro)m.gone=true
 }
 /** A field boss's own turn; true when it used it. */
 signature(e,target){
  const t=this.t,def=fieldBoss[e.sig]
  // More heroes in the fight, more health: +75% for each one after the first
  // who hit it lately. It only grows, and keeps the share already lost.
  const crowd=this.players.filter(p=>live(p)&&!p.bot&&t-(e.tags.get(p.id)??-99)<20).length
  if(crowd>e.crowd){
   const share=e.hp/e.mhp;e.crowd=crowd
   e.mhp=Math.round(e.base*(1+.75*(crowd-1)));e.hp=e.mhp*share
  }
  for(const c of e.calls)if(!c.done&&e.hp<e.mhp*c[0]){
   c.done=true
   this.announce(e.name+' 呼来了援手','','info')
   const from=this.mobs.length
   const aid=native[this.z.id]||help[this.z.base||this.z.under||this.z.id];this.addWave(e,aid?c[1].map(k=>aid[k]):c[1],e.group)
   for(const m of this.mobs.slice(from))m.calledBy=e.id
  }
  if(def.rage&&!e.rage&&e.hp<e.mhp*def.rage){
   e.rage=true;this.fx('nova',e,{c:red,r:46,flash:.3,shake:.8})
   this.announce(e.name+' 狂怒了','','info')
  }
  if(t<e.sigAt||t<e.attackAt-.2||dst(e,target)>170||!this.grid.clear(e,target))return false
  e.sigAt=t+def.cd*(e.rage?.65:1)
  e.a=dir(e,target)
  if(e.sig==='past'){this.yesterday(e,.13);return true}
  const near=this.players.filter(p=>live(p)&&dst(p,e)<190)
  if(e.sig==='saw'){
   // 旋锯横扫: a wide sweep round the foreman; step out of the circle.
   this.strikeWind(e,1.3,'旋锯横扫',false,[disk(e,58)],h=>this.harmful(e,h,.27,{physical:true}),1.5)
  }else if(e.sig==='echo'){
   // 断钟回响: three rings in turn from the guard outward; stand where one
   // has just broken. The guard's shell takes half its damage while it rings.
   e.shell=t+3.4
   const rings=[[42,0],[84,42],[126,84]]
   const one=k=>this.strikeWind(e,k?.62:1.25,'断钟回响',false,[k?ring(e,rings[k][0],rings[k][1]):disk(e,rings[0][0])],h=>{
    this.harmful(e,h,.2,{slow:.8})
    if(k<2)one(k+1)
   },k<2?.05:1.6)
   one(0)
  }else if(e.sig==='sand'){
   // 沙暴: a pit under every hero close by and two more at random.
   const spots=[...near.map(p=>at(p)),step(e,this.rng()*6.28,40+this.rng()*50),step(e,this.rng()*6.28,40+this.rng()*50)]
   this.strikeWind(e,1.5,'沙暴',false,spots.map(o=>disk(o,26)),h=>this.harmful(e,h,.36,{slow:1.2}),1.4)
  }else if(e.sig==='toll'){
   // 钟鸣震地 (can be broken off) and 钟索, a long lash at the furthest hero.
   if((e.tolls=(e.tolls||0)+1)%2){
    this.strikeWind(e,1.9,'钟鸣震地 · 可打断',true,[disk(e,82)],h=>this.harmful(e,h,.6,{stun:.5}),1.5)
   }else{
    const far=near.sort((a,b)=>dst(b,e)-dst(a,e))[0]||target
    this.strikeWind(e,1.15,'钟索',false,[bar(e,step(e,dir(e,far),175),14)],h=>this.harmful(e,h,.46,{physical:true}),1.3)
   }
  }else if(e.sig==='breach'){
   // 冰底下的东西: a shadow grows under whoever is near and the ice comes up;
   // then a long breath in, and only close to its jaw is it still.
   if((e.tolls=(e.tolls||0)+1)%2){
    this.strikeWind(e,1.7,'顶破冰面',false,[...near.map(p=>disk(p,40)),disk(step(e,this.rng()*6.28,80),40)],h=>this.harmful(e,h,.5,{physical:true,stun:.5}),1.4)
   }else{
    this.strikeWind(e,2,'吸一口气 · 可打断',true,[ring(e,128,46)],h=>this.harmful(e,h,.5,{slow:1.6}),1.5)
   }
  }else if(e.sig==='ballast'){
   // 压舱的人: the anchor chain swung round him, safe close to his stones, and
   // then his whole weight, a crack running down the planks.
   if((e.tolls=(e.tolls||0)+1)%2){
    this.strikeWind(e,1.9,'抡锚链 · 可打断',true,[ring(e,98,42)],h=>this.harmful(e,h,.56,{physical:true,stun:.4}),1.5)
   }else{
    const far=near.sort((a,b)=>dst(b,e)-dst(a,e))[0]||target
    this.strikeWind(e,1.45,'压舱石',false,[bar(e,step(e,dir(e,far),190),17)],h=>this.harmful(e,h,.5,{physical:true}),1.4)
   }
  }
  return true
 }
 summon(p){
  const z=this.z
  if(!z.center&&z.id!==5||this.bossActive||this.clear)return
  const d=dungeons.find(d=>d.id===z.region)
  const n=this.players.filter(live).length
  const strength=soloRaid(z.region)?Math.max(this.size,TUNE.raidMin):n
  const publicBoss=z.id===5
  let [x,y]=z.center||[553,351]
  const b=this.boss=this.spawn(originNames[z.id],{x,y},'chief')
  // A raid boss scales with the heroes there, never fewer than TUNE.raidMin.
  const size=1+.75*Math.max(0,(z.party?Math.max(strength,TUNE.raidMin):n)-1)
  const initial=publicBoss?6900:d.hp
  const adjust=(publicBoss||this.high||z.party?1:z.id===4?.45:.68)*(publicBoss?1:z.party?TUNE.raidBoss:TUNE.soloBoss)
  b.mhp=b.hp=Math.round(initial*size*adjust*this.swell(this.mobLevel())*(this.burden||1)*lawHp(this.law,true))
  b.boss=true;b.aggro=p.id;b.radius=z.id===7||z.id===5?24:z.id===3?19:15
  b.mtough=b.tough=(publicBoss?75:d.tough)+35*Math.max(0,strength-2)
  // Long enough for its name and its line to be read (src/spotlight.js).
  b.a=dir(b,p);b.attackAt=this.t+2.6;b.round=0
  this.bossActive=true;this.pull=this.t;if(this.run)this.run.met=this.world.time;this.rescues=Math.ceil(n/2)
  this.resetEntityState()
  for(const q of this.players){
   if(!live(q))continue
   q.hp=q.mhp;q.roll=2;q.cool={};q.lastHit=this.t;q.gaveUp=false
   if(z.id===4)q.extra=1
   if(z.id===6)q.extra=1
   if(z.id===3)q.insulated=true
   if(z.id===7)q.extra=this.seedCap()
  }
  this.fx('nova',b,{c:auras[originNames[z.id]==='wyrm'?3:1],r:67,flash:.55,shake:1.4})
  beat(this,b,'meet')
  this.play?.meet?.(this)
  if(z.id===43)this.after(2,()=>{if(live(b))this.announce('更夫：“别告诉他们。他们以为，明天会来。”','','learn')})
 }
 resetEntityState(){
  for(let point of this.points)if(point.kind==='mechanism'){point.active=true;point.lit=true;point.until=0;point.mark=0;point.used=false}
  const notch=this.z.notches&&this.point('notch')
  if(notch)notch.lit=false
  this.beacon=0;this.lastSoak=[];this.lastSoaker=0;this.sky=0;this.brokenAltars=0;this.unsealed=false
 }
 bossTurn(e,target,dt){
  const id=this.z.id,t=this.t
  if(id===4){
   for(const s of this.points)if(s.kind==='mechanism'&&s.until&&s.until<t){s.until=0;s.lit=true;this.fx('heal',s,{c:green,r:20})}
  }
  // A broken-off 五更天 lights its lanterns again.
  if(id===43)this.light(this.points.filter(p=>p.kind==='mechanism'&&!p.lit))
  if(id===47)this.point('notch').mark=0
  if(t<e.attackAt){
   if((id===4||id===6||id===7||id===43||id===47||id===51||this.play)&&dst(e,target)>53&&dst(target,e.home)<208&&t<e.attackAt-.12)this.chase(e,target,22,dt,43)
   else e.speed=0
   return
  }
  e.speed=0;e.a=dir(e,target)
  const index=e.step++%4,low=e.hp/e.mhp<.5
  if(this.play?.turn?.(this,e,target))return
  if(id===4&&(index===0||index===2||e.rebound)){
   this.stagCharge(e,target);return
  }
  if(id===6&&(index===0||index===2||e.hp<.4*e.mhp&&!e.mirrored)){
   if(index===2&&e.hp<.4*e.mhp||e.hp<.4*e.mhp&&!e.mirrored)this.dualMirror(e)
   else this.copyScript(e,target)
   return
  }
  if(id===3&&(index===0||index===2)){this.tide(e);return}
  if(id===7){
   if(e.hp/e.mhp<.35&&(!e.eclipse||index===2)){this.sunfall(e);return}
   if(index===0){this.soak(e);return}
   if(index===2){this.burn(e);return}
  }
  if(id===43){
   if(e.hp/e.mhp<.35&&(!e.fifth||index===2)){this.fifthWatch(e,target);return}
   if(index===0){this.yesterday(e,.2);return}
   if(index===2){this.gong(e);return}
  }
  if(id===47){
   // Below 30% he stops once, to ask the only thing he wants to know.
   if(!e.asked&&e.hp<e.mhp*.3){e.step=0;this.ask(e);return}
   const turn=(e.step-1)%6
   if(turn===0){this.hands(e);return}
   if(turn===2){this.count(e);return}
   if(turn===4&&this.rollCall(e))return
  }
  if(id===51){
   // Below 30% he names one hero for all of it, once.
   if(!e.bore&&e.hp<e.mhp*.3){e.step=0;bear(this,e,vow);return}
   const turn=(e.step-1)%6
   if(turn===0){weigh(this,e);return}
   if(turn===2){verdict(this,e);return}
   if(turn===4){bells(this,e);return}
  }
  if(id===5&&index%2===0){this.whaleSong(e);return}
  if(index===1&&low&&(id===3||id===7)){
   // Alternate geometry in the ordinary sweep slot. Never add a second
   // damage call where the two arms meet or advance a mechanic's counter.
   const tide=id===3,a=dir(e,target)
   const across=angle=>bar(step(target,angle,-68),step(target,angle,68),12)
   const ranged=dst(e,target)>75
   const marks=tide?[across(a),across(a+Math.PI/2)]:
    ranged?[disk(target,37),fan(e,target,79,.46)]:[fan(e,target,79,1.14),disk(target,29)]
   const props=ranged?{}:{physical:true,slow:1.2}
   this.strikeWind(e,1.22,tide?'退潮 · 十字浪':'蚀日 · 龙息追焰',false,marks,h=>this.harmful(e,h,.205,props),1.22)
   this.advice=tide?'斜向离开交叉水道':'向侧面跑，离开龙息和火圈'
   return
  }
  if(index===1){
   const ranged=dst(e,target)>75
   let attacks=ranged?[disk(target,37)]:[fan(e,target,79,1.14)]
   this.strikeWind(e,1.22,ranged?'碎石坠落':'横扫',false,attacks,h=>this.harmful(e,h,this.z.party?.205:.132,ranged?{}:{physical:true,slow:1.2}),low?1.22:1.62)
   this.advice=ranged?'跑出落点':'离开扇面，或在命中前闪避'
  }else{
   let marks=e.round++%2===0?[ring(e,149,42)]:this.players.filter(live).map(q=>disk(q,28))
   this.strikeWind(e,1.8,marks[0]?.inner?'空心回响':'碎光降落',true,marks,h=>this.harmful(e,h,this.z.party?.24:.173),1.73)
   this.advice=marks[0]?.inner?'靠近内圈安全区，或打断读条':'离开脚下落点，蓝纹可打断'
  }
 }

 stagCharge(e,target){
  const follow={follow:target.id,freeze:this.t+.83,length:185}
  const h=bar(e,step(e,dir(e,target),185),15,follow)
  const again=e.rebound
  e.rebound=false
  this.advice=again?'折返冲锋 · 借第二根树柱破韧':'保持红线穿过金柱，实线时横向闪避'
  this.strikeWind(e,1.5,again?'折角回身':'荆棘冲锋',false,[h],marks=>{
   const start=at(e),to=marks[0].to
   const cols=this.points.filter(p=>p.kind==='mechanism'&&p.lit&&ray(p,start,to)<26)
   const first=cols.sort((a,b)=>dst(a,start)-dst(b,start))[0]
   const endpoint=first?at(first):to
   if(first)marks[0].to=endpoint
   this.harmful(e,marks,.24)
   this.impel(e,endpoint,185,.42,.11)
   this.after(.43,()=>{
    if(first){
     first.until=this.t+20;first.lit=false
     this.fx('burst',first,{c:amber,r:39,flash:.45,shake:1.4})
     this.fracture(target,e);this.advice='撞柱成功 · 趁破韧集中攻击'
    }else{
     this.field('briar',e,31,6,'#f07756',{damage:.047})
     if(!again&&(e.hp<e.mhp*.5||this.high)){e.rebound=true;e.attackAt=this.t+.59}
    }
   },e)
  },2.15)
 }
 copyScript(e,target){
  const near=this.point('page1'),far=this.point('page2')
  const page=dst(near,target)<=dst(far,target)?near:far
  page.mark=this.t+2.01
  const q=target.lastSkill||'H01Q',line=['H02Q','H05Q','H04R','B03','H03E','H01E','H07E','F04','H09X','H08X']
  const detail=line.includes(q)?bar(e,step(e,dir(e,target),160),18):
   ['H01Q','H03Q','H12X','F01'].includes(q)?fan(e,target,94,1.29):disk(target,48)
  this.field('ink',e,31,2,'#ad96e0',{who:e.id})
  this.advice='打断馆长，或到发亮的书页按 F 封印'
  this.wind(e,2,'抄写 · '+(target.lastSkill?this.titleFor(q):'墨刃'),true,[detail],marks=>{
   this.harmful(e,marks,.28)
   if(this.mobs.filter(v=>v.kind==='double'&&live(v)).length<2)this.addWave(step(e,e.a+1.4,38),['double'])
  },1.77)
 }
 dualMirror(e){
  e.mirrored=true
  const a=this.point('mirrorW'),b=this.point('mirrorE'),p=closest(this.players,e)
  const near=dst(a,p)<dst(b,p)?a:b,far=near===a?b:a
  near.mark=this.t+3.2;near.used=false
  this.advice='到近镜按 F 关镜，站在它的阴影内'
  this.wind(e,3.2,'双镜 · 昼夜相接',false,[disk(far,282,{mirror:near.id,shape:'all',safe:at(near),safeR:36})],()=>{
   this.fx('wave',far,{to:at(near),c:blue,r:39,flash:.46})
   for(let q of this.players)if(!near.used||!inside(q,near,36))this.hurt(q,e,.31)
   if(near.used)this.fracture(p,e,3)
  },1.88)
 }
 tide(e){
  const list=this.players.filter(live)
  if(!list.length)return
  const n=Math.min(3,Math.floor(list.length/2)||1)
  const assigned=list.slice().sort((a,b)=>(a.bot?1:0)-(b.bot?1:0))
  if(e.round%2===1&&assigned.every(p=>!p.bot))assigned.push(assigned.shift())
  const bells=this.points.filter(s=>s.kind==='mechanism')
  const time=this.t
  for(let b of bells){b.mark=0;b.owner=0;b.lit=false;b.used=false}
  const marks=assigned.slice(0,n).map((p,i)=>{
   const bell=bells[(i+e.round)%3]
   bell.mark=time+3.0;bell.owner=p.id;bell.lit=true
   return bar(e,step(e,dir(e,p),277),12,{follow:p.id,freeze:time+2.39,length:277,bell:bell.id,alert:time+1.4})
  })
  e.round++;this.advice='被点名者让潮线穿过自己的钟，实线后闪避'
  this.wind(e,3,'逆潮 · 校音',false,marks,lines=>{
   const lit=bells.filter(b=>b.lit)
   let misses=0,success=0
   for(let b of lit){
    const struck=lines.some(h=>ray(b,h,h.to)<24)
    b.used=struck;b.owner=0;b.mark=0
    if(struck){success++;this.fx('nova',b,{c:amber,r:36,flash:.36})}
    else{misses++;this.addWave(b,['ray']);b.mark=this.t+4}
   }
   this.harmful(e,lines,.35,{slow:1.8})
   const rebound=e.hp<e.mhp*.5
   if(rebound){
    const returns=lines.map(h=>({...bar(h.to,h,13),start:this.t,end:this.t+.96,c:'#e39a58',id:this.id(),source:e.id}))
    this.threats.push(...returns)
    this.advice='原路折返 · 让开刚才的潮线'
    this.after(.96,()=>{this.harmful(e,returns,.29,{slow:1.55});this.threats=this.threats.filter(m=>!returns.includes(m))},e)
   }
   this.after(rebound?.98:.08,()=>{
    if(success>0){
     this.fracture(assigned[0],e,5-misses);this.advice='钟声共鸣 · 集火停摆的巨像'
     if(!misses)for(const p of list)this.heal(null,p,p.mhp*.14)
    }
    else this.advice='没敲响钟 · 清理灯鳐，或接近失声的钟按 F'
   },e)
  },2.05)
 }
 soak(e){
  let order=this.players.filter(live)
  const n=order.length
  const can=order.filter(p=>!this.lastSoak.includes(p.id))
  const lead=(can.length?can:order)[e.round%(can.length||n)],end=this.t+2.2
  // A fixed footprint, never a unit. Only a run started alone gets one.
  const solo=this.run?.solo,shadow=lead.trail?.[0]||lead
  const h=solo?disk(shadow,32,{step:true,a:lead.a,c:'#ffb65c'}):
   disk(lead,32,{shape:'soak',c:'#ffb65c',follow:lead.id,freeze:end,need:2})
  this.advice=solo?'昨日之影 · 回到三秒前的金色足印':'两人站进金环分摊 · 脆弱者退出'
  this.wind(e,2.2,'同烬龙息',false,[h],marks=>{
   const group=unitsIn(order,marks[0],32)
   const ok=group.filter(p=>n<4&&p!==lead||!this.lastSoak.includes(p.id))
   this.fx('beam',e,{to:at(lead),c:'#ff8533',flash:.65,r:16})
   this.fx('nova',lead,{c:amber,flash:.62,r:32,shake:1.05})
   if(solo?live(lead)&&dst(lead,h)<=h.r:ok.length>=2&&ok.includes(lead)){
    if(solo)this.note(lead,'昨日之影 · 分摊成功','g13')
    const helper=solo?lead:ok.find(p=>p!==lead)
    this.lastSoak=solo?[]:[lead.id,...n>=4?[helper.id]:[]]
    for(const p of solo?[lead]:[lead,helper]){
     this.hurt(p,e,.40,{dot:true})
     if(n<=3)this.after(2,()=>this.heal(null,p,p.mhp*.20),p)
     this.fx('number',p,{text:'分摊',style:'word',c:amber})
    }
    this.stagger(helper,e,28);this.advice=solo?'昨日之影 · 分摊成功':'分摊成功 · 离开上一轮接息的人'
   }else{
    this.lastSoak=[lead.id]
    if(solo)this.note(lead,'错过足印 · 独自承受龙息','g13')
    this.hurt(lead,e,2,{must:true})
    this.advice=solo?'错过足印 · 独自承受龙息':'接息者倒地 · 靠近按 F 救援'
   }
   e.round++
  },2.21)
 }
 burn(e){
  const altars=this.points.filter(x=>x.kind==='mechanism'&&x.lit)
  if(!altars.length){this.wipe('三座日坛熄灭');return}
  const altar=altars[e.round%altars.length]
  altar.mark=this.t+3.5;altar.used=false
  this.advice='去燃烧的日坛按 F，消耗光种保住它'
  if(!this.players.some(p=>p.extra>0&&live(p)))this.addWave(altar,['acolyte','acolyte'])
  this.wind(e,3.5,'熄灭日坛',false,[disk(altar,30,{c:'#fcc66b',support:true})],()=>{
   if(!altar.used){
    altar.lit=false;this.fx('smoke',altar,{r:28,c:red})
    if(!this.points.some(x=>x.kind==='mechanism'&&x.lit))this.wipe('三座日坛熄灭')
   }else this.stagger(this.players.find(live),e,36)
   altar.mark=0
  },1.41)
 }
 sunfall(e){
  const safe=this.points.filter(p=>p.kind==='mechanism'&&p.lit)
  if(!safe.length){this.wipe('三座日坛熄灭');return}
  e.eclipse=true
  const circles=safe.map(p=>({...step(p,dir(e,p),9),r:37}))
  this.advice='靠近亮坛的背光面，或打断吞光'
  for(let p of safe){p.mark=this.t+3.3;p.used=false}
  this.wind(e,3.3,'黑日坠落 · 吞光',true,[disk(e,229,{shape:'all',safeList:circles,c:'#ef805b'})],()=>{
   for(const q of this.players)if(!circles.some(s=>inside(q,s,s.r)))this.hurt(q,e,.68,{dot:true})
   for(let p of safe)p.mark=0
   this.fx('meteor',e,{r:157,c:red,shake:1.9,flash:.75})
   this.fracture(null,e,4)
  },2.12)
 }
 /** 昨日之影: a shadow walks the last steps of every hero again, and each
  * footprint strikes in the order it was made. Do not go back the way you
  * came. Half way down the watchman's shadow stays and fights. */
 yesterday(e,power){
  const lead=1.25,gap=.15,hit=new Set(),steps=[]
  for(const p of this.players)if(live(p)){
   const path=[]
   for(const q of [...p.trail||[],at(p)])if(!path.length||dst(path.at(-1),q)>=19)path.push(at(q))
   path.slice(-9).forEach((q,i,all)=>steps.push([i,disk(q,17,{step:true,a:dir(all[Math.max(0,i-1)],all[i]||q)})]))
  }
  const long=lead+gap*Math.max(0,...steps.map(s=>s[0]))
  this.advice='昨日之影走你刚走过的路 · 往没去过的地方走'
  this.wind(e,lead,'昨日之影',false,[],()=>{},e.boss?1.5+long-lead:1.2)
  if(!e.cast)return
  for(const [i,s] of steps){
   const h={id:this.id(),source:0,start:this.t,end:this.t+lead+gap*i,c:'#b48cff',...s}
   this.threats.push(h)
   this.after(lead+gap*i,()=>{
    if(e.stagger>this.t)return
    this.fx('burst',h,{c:h.c,r:h.r,flash:.1,shake:.12})
    for(const p of this.players)if(live(p)&&!hit.has(p.id)&&expose(p,h)){hit.add(p.id);this.hurt(p,e,power,{slow:1})}
   },e)
  }
  if(e.boss&&e.hp<e.mhp*.6&&!this.mobs.some(v=>v.group==='adds'&&live(v)))
   this.after(long,()=>this.addWave(steps.at(-1)[1],['echoes']),e)
 }
 /** 敲更: the beat runs outward ring by ring, and below half health back in
  * again. Stand where it has just passed. The first stroke can be broken. */
 gong(e){
  const rings=[[50,0],[100,50],[152,100]],turns=e.hp<e.mhp*.5?[0,1,2,1,0]:[0,1,2]
  this.advice='锣声一圈圈往外走 · 等它过去，再站进刚响过的地方'
  const beat=k=>this.strikeWind(e,k?.74:1.5,k?'敲更 · 第 '+(k+1)+' 声':'敲更 · 可打断',!k,[rings[turns[k]][1]?ring(e,...rings[turns[k]]):disk(e,rings[0][0])],h=>{
   this.harmful(e,h,.19,{slow:.6})
   if(k+1<turns.length)beat(k+1)
  },k+1<turns.length?.05:1.7)
  beat(0)
 }
 /** 五更天: the five lanterns go out one by one. Only the last one still
  * burning keeps the dark off. The far ones go first, so a hero who keeps to
  * the nearest light ends up beside the last one with time to walk under it. */
 fifthWatch(e,target){
  e.fifth=true
  const lamps=this.points.filter(p=>p.kind==='mechanism')
  for(const p of lamps){p.lit=true;p.mark=0}
  const reach=lamps.map((_,i)=>i).filter(i=>dst(lamps[i],target)<300)
  const last=reach.length?reach[Math.floor(this.rng()*reach.length)]:lamps.indexOf(closest(lamps,target))
  const order=lamps.map((_,i)=>i).filter(i=>i!==last).sort((a,b)=>dst(lamps[b],lamps[last])-dst(lamps[a],lamps[last]))
  const spots=lamps.map(p=>({...at(p),r:40})),from=1.3,gap=.95,grace=3.6,long=from+gap*(order.length-1)+grace
  this.advice='灯会一盏盏灭 · 跑到最后还亮着的那盏灯下'
  this.wind(e,long,'五更天 · 灯要灭了',false,[disk(e,229,{shape:'all',safeList:spots.slice(),c:'#8f9cff'})],()=>{
   for(const q of this.players)if(live(q)&&!inside(q,spots[last],spots[last].r))this.hurt(q,e,.62,{dot:true})
   this.fx('nova',e,{r:157,c:'#8f9cff',shake:1.7,flash:.7})
   this.light(lamps)
   this.fracture(null,e,4)
   this.advice='天亮了一瞬 · 趁他停手集中攻击'
  },2.1)
  const cast=e.cast
  order.forEach((i,k)=>this.after(from+gap*k,()=>{
   if(!cast||e.cast!==cast)return
   lamps[i].lit=false;this.fx('smoke',lamps[i],{r:24,c:'#8f9cff'})
   cast.refs[0].safeList=cast.refs[0].safeList.filter(s=>s!==spots[i])
   if(k===order.length-1){lamps[last].mark=this.t+grace;this.advice='就剩这一盏 · 快到'+lamps[last].name+'下面'}
  },e))
 }
 /** 走针: he takes the middle of the dial and a long hand goes round it once
  * and a bit. Walk with it close to the middle, or roll through it. Near the
  * end a second hand comes the other way. */
 hands(e){
  const [x,y,...rim]=this.z.dial,o={x,y},both=e.hp<e.mhp*.3,lead=1.7,turn=7.2,w=TWO*1.12/turn
  const near=closest(this.players,o,Infinity)||e,a=dir(o,near)+Math.PI,from=this.t+lead
  this.impel(e,o,dst(e,o)+2,.5,0)
  this.advice=both?'两根针对着转 · 翻滚穿过去':'跟着长针转，或者翻滚穿过它'
  this.wind(e,lead+turn,both?'双针 · 对着走':'走针',false,(both?[1,-1]:[e.round++%2?-1:1]).map(k=>{
   const h={shape:'line',r:8,c:'#ffd27a',hand:{x,y,a,w:w*k,at:from,rim}}
   return {...h,...handAt(h,this.t)}
  }),()=>{this.advice='针停了 · 趁现在集中攻击'},1.5)
  if(e.cast)e.cast.hit=new Map()
 }
 sweepHand(e,h){
  Object.assign(h,handAt(h,this.t))
  // The first of two hands may have ended the cast already.
  if(this.t<h.hand.at||!e.cast)return
  const hit=e.cast.hit
  for(const p of this.allies())if(live(p)&&!(hit.get(p.id)>this.t)&&!(p.invuln>this.t)&&expose(p,h)){
   hit.set(p.id,this.t+1.5)
   this.fx('burst',p,{c:'#ffd27a',r:16,flash:.12,shake:.3});this.hurt(p,e,.25,{slow:.7})
  }
 }
 /** Heroes run by the computer: roll against the hand as it reaches them. */
 meetHand(p){
  for(const h of this.threats)if(h.hand&&this.t>=h.hand.at-.1){
   const o=h.hand,side=Math.sign(o.w),r=Math.max(12,dst(o,p)),ahead=(((dir(o,p)-h.a)*side)%TWO+TWO)%TWO
   const gap=(ahead*r-15)/(Math.abs(o.w)*r)
   if(ahead<Math.PI&&gap<.14)return step(o,dir(o,p)-side*Math.min(1.4,52/r),r)
  }
  return null
 }
 /** 数钟: thirteen strokes. On the last, only the empty notch is safe; below
  * 60% it moves once while he counts. */
 count(e){
  const fast=e.hp<e.mhp*.3,lead=.9,gap=fast?.42:.55,long=lead+gap*13,all=this.z.notches
  const crew=this.players.filter(live),spot=i=>({x:all[i][0],y:all[i][1],r:38}),mark=this.point('notch')
  const far=i=>Math.max(...crew.map(p=>dst(p,spot(i)))),fits=all.map((_,i)=>i).filter(i=>i!==e.notch&&far(i)<(fast?235:300))
  let seat=fits.length?fits[Math.floor(this.rng()*fits.length)]:all.map((_,i)=>i).sort((a,b)=>far(a)-far(b))[0]
  const place=i=>{e.notch=i;Object.assign(mark,{x:all[i][0],y:all[i][1],mark:e.cast.end})}
  this.advice='数着钟声 · 第十三下之前站进发光的空刻度'
  this.wind(e,long,'数钟 · 十三下',false,[disk(e,229,{shape:'all',safeList:[spot(seat)],c:'#ffb166'})],()=>{
   mark.mark=0
   const safe=spot(e.notch)
   let missed=0
   for(const q of this.players)if(live(q)&&!inside(q,safe,safe.r)){missed++;this.hurt(q,e,.62,{dot:true})}
   this.fx('nova',e,{r:157,c:'#ffb166',shake:1.8,flash:.7,toll:13});this.fx('rise',safe,{c:amber,r:36})
   this.advice=missed?'下一次早点站进空刻度':'全都站住了 · 他停了一下'
   if(!missed)this.fracture(null,e,3.5)
  },2)
  const cast=e.cast;if(!cast)return
  place(seat)
  for(let k=1;k<13;k++)this.after(lead+gap*k,()=>{
   if(e.cast!==cast)return
   this.fx('nova',e,{r:20+k*2.2,c:amber,flash:.05,toll:k});this.fx('number',e,{text:tolls[k-1],style:'word',c:amber})
   this.advice='第 '+k+' 下 · 第十三下之前站进发光的空刻度'
   if(k===5&&e.hp<e.mhp*.6){
    const next=(seat+(this.rng()<.5?2:11))%13
    seat=next;cast.refs[0].safeList=[spot(next)];place(next);this.fx('rise',spot(next),{c:amber,r:30})
    this.announce('空刻度换位置了')
   }
  },e)
 }
 /** 点名: one hero is shut under a bell. The others have to break it. */
 rollCall(e){
  const crew=this.players.filter(p=>live(p)&&!p.disconnected)
  if(crew.length<2)return false
  const pool=crew.filter(p=>p.id!==e.called),who=pool[Math.floor(this.rng()*pool.length)]
  e.called=who.id
  const w=this.jarWords()
  this.advice='点到了'+(who.alias||who.name)+' · '+w.lead
  this.wind(e,1.8,w.call+' · '+(who.alias||who.name),false,[disk(who,24,{follow:who.id,freeze:this.t+1.8,support:true,c:w.c})],marks=>{
   const p=this.players.find(q=>q.id===marks[0].follow&&live(q))
   if(p&&this.players.some(q=>q!==p&&live(q)))this.encase(e,p)
  },2.4)
  return true
 }
 /** Shut in a bell, or in ice: the same thing in other words. */
 jarWords(){return this.play?.jar||{c:'#9fc4ff',call:'点名',lead:'准备打碎钟罩救人',hint:'打碎钟罩，把{0}救出来',self:'你被关进了空时 · 等队友打碎钟罩',all:'被关起来了 · 打碎钟罩救人',free:'钟罩碎了 · 人救出来了'}}
 encase(e,p){
  const w=this.jarWords()
  const j=this.spawn('jar',p,'adds'),n=this.players.filter(live).length
  // About four seconds of work for everybody who is still outside.
  j.mhp=j.hp=Math.max(1,Math.round(e.mhp*TUNE.jar*(n-1)/n))
  Object.assign(j,{jar:p.id,until:this.t+10,next:this.t+1,radius:12,elite:true,aggro:p.id,tough:0,mtough:0},at(p))
  p.jar=j.id;p.stun=p.invuln=j.until;p.hold=null;p.dash=null;p.route=null;p.lock=0;p.speed=0
  this.fx('nova',p,{c:w.c,r:34,flash:.35,shake:.7})
  this.advice=w.hint.replace('{0}',p.alias||p.name)
  for(const q of this.players)if(!q.bot)this.note(q,q===p?w.self:(p.alias||p.name)+w.all,'g13')
 }
 tickJar(j){
  const p=this.players.find(q=>q.id===j.jar)
  if(!p||!live(p)||!this.bossActive){this.unjar(j);return}
  Object.assign(j,at(p));j.speed=0
  if(this.t>=j.until){this.unjar(j);this.hurt(p,this.boss,.28,{must:true,dot:true});return}
  if(this.t>=j.next){j.next=this.t+1;this.hurt(p,this.boss,.04,{must:true,dot:true})}
 }
 unjar(j){
  const p=this.players.find(q=>q.jar===j.id)
  j.dead=j.gone=true
  if(p){p.jar=0;p.stun=0;p.invuln=this.t+.8;this.fx('break',p,{c:'#9fc4ff',r:30,flash:.3})}
 }
 /** The one question, and the answer of somebody in the party. */
 ask(e){
  e.asked=true;this.advice='他停下来了'
  this.announce('守钟人：“名单上要是有你的朋友，你敲不敲？”','','learn')
  this.wind(e,5.2,'……',false,[],()=>{this.advice='他又举起了钟锤 · 这次有两根针'},.4)
  const crew=this.players.filter(p=>!p.disconnected),who=crew.find(p=>p.hero===8)||crew.find(p=>!p.bot)||crew[0]
  if(who)this.after(2.7,()=>this.announce(answer(who.hero),'','learn'),e)
 }
 /** 钟摆前庭: the pendulum swings again while somebody is in the hall. It does
  * not care whom it hits. */
 pendulum(){
  const [x,y,tx,ty]=this.z.swing,t=this.t
  if(!this.swingAt){if(this.players.some(p=>live(p)&&p.x>250))this.swingAt=t+5;return}
  if(t<this.swingAt||this.ready())return
  this.swingAt=t+9.5;this.swings=(this.swings||0)+1
  const ends=[{x,y},{x:tx,y:ty}];if(this.swings%2===0)ends.reverse()
  const h={id:this.id(),source:0,start:t,end:t+2.4,c:'#ffbd6b',shape:'line',...ends[0],to:ends[1],r:19,swing:true}
  this.threats.push(h)
  if(this.swings===1)this.announce('钟摆动了 · 让开地上的长线，也可以把怪引过去')
  this.after(2.4,()=>{
   this.fx('wave',h,{to:h.to,r:h.r,c:h.c,shake:.8,flash:.12})
   for(const p of this.allies())if(live(p)&&expose(p,h))this.hurt(p,null,.2,{slow:1})
   for(const m of this.mobs)if(live(m)&&!m.dummy&&expose(m,h)){
    const lost=Math.round(Math.min(m.hp-1,m.mhp*(m.elite?.06:.2)))
    if(lost>0){m.hp-=lost;this.fx('number',m,{text:'-'+lost,style:'word',c:h.c})}
   }
  })
 }
 light(lamps){for(const p of lamps){p.lit=true;p.mark=0}}
 whaleSong(e){
  const choir=this.points.filter(p=>p.id.startsWith('wave'))
  const spot=choir[e.round++%2]
  spot.mark=this.t+4.65;spot.used=false
  this.advice='到鸣钟边按 F，赶在落星前击碎护壳'
  const count=Math.max(1,[...e.tags.values()].filter(t=>this.t-t<=20).length)
  e.mtough=65+25*(count-1);e.tough=e.mtough;e.shell=this.t+4.65
  this.wind(e,4.65,'群星拍岸',false,this.players.filter(live).map(q=>disk(q,45)),marks=>{
   e.shell=0
   this.harmful(e,marks,.22)
   if(!spot.used)this.harmful(e,[ring(e,152,45)],.14)
   spot.mark=0
  },1.62)
 }
}

