/**
 * Replays run in an isolated Game, with the real damage and casting code.
 * No browser storage, no room connection and no permanent rewards.
 */
import {Game,frameDt} from './game.js'
import {playable,skills,dir,step,seedRng} from './core.js'
import {decks,reels,staged} from './reels.js'
import {createProfile} from './loot.js'
import {setHero} from './combat.js'
import {kindle} from './kits.js'

export {decks,reels,staged} from './reels.js'
/** How long a rehearsal lasts when 2.68 seconds will not do, and how far into
 * it the best moment comes when it is not .35. */
const hold={H02P:5.42,H02R:3.25,H02E:4,H02X:4,H04R:5.1,H04E:4,H04X:2.8,H05P:4.6,H05R:6.24,H05W:5.61,H06W:4.56,H06P:4.2,H06R:7.21,
 H01W:3.9,H01R:5.6,H01X:4,K01Q:3.4,K01R:3.4,H07P:4.5,H07W:4.3,H07R:5.6,H07X:5,K07P:5,K07R:3.4,H08P:4.6,H08W:3.6,H08E:4.6,H08R:5.6,H08X:4.4,
 K08P:5,K08Q:4.6,K08E:4.6,K08R:6.4,K08X:5,H09P:4.6,H09R:4.6,H09X:3.2,K09P:4.6,K09W:3.4,K09X:3.4,K09R:7.2,H10P:4.6,H10E:5.6,H10R:5.6,H10X:5,K10W:3.6,K10R:3.6,K10X:6.4,
 H11P:5.6,H11R:6,H11X:5,K11P:3.6,K11W:4.6,K11E:5.6,K11R:7.4,H12P:5,H12R:3.4,K12P:5,K12Q:3.2,K12E:3.2,K12R:6.4,K12X:3.6,
 H13P:5,H13Q:5,H13W:3.6,H13E:4.6,H13R:7,H13X:7,K13P:5,K13R:6,K13X:6,F01:3.44,F02:2.89,F03:5.68,B04:3.36}
const ages={H02P:3.76,H02Q:.2,H02W:1,H02E:.17,H02R:.47,H02X:.6,H03P:.76,H03Q:.39,H03W:.27,H03E:.2,H03R:.65,H03X:.24,H04P:.39,H04Q:.43,H04W:.32,H04E:.62,H04R:.31,H04X:.2,
 H05P:2.55,H05Q:.14,H05W:.4,H05E:.46,H05R:.94,H06P:.82,H06Q:.32,H06W:.51,H06E:.15,H06R:.57,F01:.47,F02:.36,F03:.48,F04:.39,B01:.49,B02:.95,B03:.28,B04:.86,
 H01P:1,H01E:.19,H01R:.3,H01W:2.55,H07P:1.2,H07R:3.05,H07E:.2,H08P:1.1,H08W:.7,H08R:1.9,H08E:3.05,H09R:2.1,H09X:1.45,H10E:1.3,H11P:3.4,H12R:.7,K12Q:1.05,K12E:1.3,K12R:1.6,K12X:1.45,
 H13E:3.05,H13R:1.3,H13X:1.7,K01R:.6,K07W:.3,K08X:.85,K08R:1.5,K09R:1.4,K10W:1.55,K10R:.6,K10X:1.4,K11E:1.2,K11R:1.5,K13R:.9}
const temp={F01:1,F02:7,F03:4,F04:4,B01:3,B02:2,B03:4,B04:4}
/** Heroes who fight at arm's length: on stage they stand nearer. */
const melee=new Set([1,3,11,12]),far=new Set(['H02P','H02R','H02Q','H04R','H05Q','H09P','H09Q','H10Q','B03','H01E','H11E'])
const close=new Set(['H04E','H05W','F01','F02','H08E','H13E'])
/** Rehearsals with a friend on stage: who, and where from the hero (turn, distance). */
const guest={H01E:[9,.5,84],H01R:[9,3,34],H02X:[9,2.2,48],H04X:[9,-1.2,120],H07P:[12,2.4,40],H07Q:[12,2.4,40],H07W:[12,2.4,40],H07R:[12,2.4,40],H07X:[12,2.4,40],
 H10P:[1,1.5,46],H10Q:[1,1.5,46],H10W:[1,1.5,46],H10E:[1,1.5,40],H10R:[1,1.5,46],H10X:[1,1.5,52],H11P:[9,2.6,40],H11W:[9,1.5,52],H11E:[9,.5,84],H11R:[9,2.6,40],H11X:[9,1.5,62],
 K13P:[1,1.5,46],K13Q:[1,1.5,46],K13W:[1,1.5,46],K13E:[1,1.5,46],K13R:[1,1.5,46],K13X:[1,1.5,52]}
export class Playbill{
 constructor(key){
  this.paused=false;this.slow=1;this.clean=false;this.reset(key)
 }
 reset(key=this.key){
  this.key=staged(key)?key:'H01R'
  key=this.key
  const group=this.group=decks.findIndex(l=>l.includes(key)||l[0].slice(1,3)===key.slice(1,3)&&/^[HK]/.test(key)&&l[0][0]==='H')
  const hero=group===playable.length?temp[key]:playable[group]
  const deck=decks[group].filter(k=>group===playable.length||k[0]===key[0])
  this.page=deck.includes(key)?deck:deck.concat(key);this.index=this.page.indexOf(key)
  this.info=skills[key];this.hero=hero
  this.duration=hold[key]||2.68
  this.highlight=.39+(ages[key]??.35);this.elapsed=0;this.bank=0;this.paused=false
  this.clean=false;this.raised=false
  const world=this.world=new Game({rng:seedRng(948),swarm:false}),p=this.actor=world.join(createProfile(hero,true))
  if(key[0]==='K'){p.data.styles[hero-1]=1;setHero(p)}
  p.scene.leave(p)
  const b=world.scene(7)
  const own=/^[HK]/.test(key),range=far.has(key)?116:close.has(key)||own&&melee.has(hero)?40:key==='B01'?72:83
  const actor={x:441-range*.44,y:294+range*.163}
  b.enter(p,actor)
  b.clear=true
  b.mobs=[];b.pets=[]
  const origin=2.14,aim=step(p,origin,range)
  const add=(d,a)=>{
   const v=b.spawn('dummy',step(aim,a,d),'training')
   v.a=dir(v,p);v.attackAt=Number.MAX_VALUE;return v
  }
  const v=add(0,0)
  if(!['H03P','H03W','H05P','H06P','H02P'].includes(key)){
   const narrow=key==='H02Q'?16:24
   add(narrow,origin+1.54);add(narrow,origin-1.54)
  }
  if(hero===6)b.pet(p,'wolf',step(p,1.15,24))
  p.a=dir(p,v);p.invuln=0;p.hp=p.mhp*.64
  p.attackAt=Number.MAX_VALUE;p.mail=[]
  this.focus={x:441,y:292,dx:0,dy:key==='B04'?-28:['H02R','H02P','H05R'].includes(key)?-15:2}
  this.width=['B04','H04R'].includes(key)?393:349
  // A friend stands in where a skill needs one, hurt enough to be worth it.
  let pal=null
  if(guest[key]){
   const [n,turn,far]=guest[key]
   pal=world.join(createProfile(n,true));pal.scene.leave(pal);b.enter(pal,step(p,origin+turn,far))
   pal.a=dir(pal,v);pal.hp=pal.mhp*.42;pal.attackAt=Number.MAX_VALUE;pal.invuln=0
  }
  const slot=['Q','W','X','R'].indexOf(key[3]==='E'?'X':key[3])
  const i=slot>=0?slot:(key==='B04'?3:1)
  if(!key.endsWith('P'))p.book[i]=key
  const cast=n=>world.send(p,{op:'cast',i:n,x:v.x,y:v.y,manual:true})
  const strike=(u=p)=>{u.attackAt=0;b.basic(u,v);u.attackAt=Number.MAX_VALUE}
  const incoming=(u=p)=>{
   b.fx('slash',v,{a:dir(v,u?.id?u:p),r:42,angle:.78,c:'#ff7639'})
   v.dummy=false;b.hurt(u?.id?u:p,v,.12);v.dummy=true
  }
  const after=(sec,fn)=>b.after(.39+sec,fn,p)
  const show=()=>{this.raised=true}
  after(0,show)
  ready(p,v,key,b)
  if(!key.endsWith('P'))after(0,()=>cast(i))
  switch(key){
  // ---- the three friends with one kit, and what anybody can learn
  case 'F01':after(.6,incoming);break
  case 'H03W':after(.46,incoming);break
  case 'H02P':case 'H05P':for(let j=0;j<3;j++)after(j*1.1,strike);if(hero===2)after(3.3,()=>cast(3));break
  case 'H03P':after(0,()=>b.dodge(p,step(p,origin+.59,41)));after(.13,incoming);after(.52,()=>cast(0));break
  case 'H04P':after(0,()=>cast(0));break
  case 'H06P':after(0,()=>{p.target=v.id});break
  case 'H02W':case 'B02':after(.8,()=>cast(0));break
  case 'H02X':for(let j=0;j<4;j++)after(.5+j*.8,()=>{strike();strike(pal)});break
  case 'H03X':v.stagger=9;break
  // ---- habits
  case 'H01P':after(0,incoming);after(.55,strike);break
  case 'K01P':after(0,()=>cast(0));after(.7,strike);after(1.5,strike);break
  case 'H07P':case 'H12P':case 'K12P':case 'H09P':case 'K09P':for(let j=0;j<(hero===12?6:3);j++)after(j*(hero===12?.7:1.1),()=>{strike();if(pal)strike(pal)});break
  case 'K07P':for(let j=0;j<3;j++)after(j*.7,()=>{p.cool={};cast(0)});after(2.3,()=>{p.cool={};p.stack=5;cast(1)});break
  case 'H08P':for(let j=0;j<5;j++)after(j*.6,()=>{p.cool={};cast(0)});break
  case 'K08P':for(let j=0;j<3;j++)after(j*.7,()=>{p.cool={};cast(0)});break
  case 'K10P':after(0,()=>cast(0));break
  case 'H11P':for(let j=0;j<10;j++)after(j*.33,incoming);break
  case 'K11P':for(let j=0;j<5;j++)after(j*.5,incoming);break
  case 'H13P':after(0,()=>{p.target=v.id;p.engaged=b.t+9});break
  // ---- skills that want an answer
  case 'H01W':case 'K12W':after(.5,incoming);after(.85,incoming);break
  case 'H01R':for(let j=0;j<4;j++)after(.8+j*.9,()=>incoming(pal));break
  case 'H01X':for(let j=0;j<3;j++)after(.6+j*.7,incoming);break
  case 'K11W':for(let j=0;j<5;j++)after(.4+j*.6,incoming);break
  case 'K01Q':after(.6,strike);after(1.3,strike);break
  case 'H11W':case 'H11E':after(.6,()=>incoming(pal));break
  case 'H11X':for(let j=0;j<3;j++)after(.8+j*.9,()=>incoming(pal));break
  case 'H10X':for(let j=1;j<4;j++)after(j,()=>b.heal(p,pal,p.stat.power));break
  case 'H07W':case 'H07X':for(let j=0;j<4;j++)after(.5+j*.8,()=>{strike();strike(pal)});break
  case 'H09E':after(.6,()=>{p.cool={};cast(0)});break
  case 'H12E':case 'K09E':after(.75,()=>cast(i));break
  case 'H13Q':after(0,()=>{p.engaged=b.t+9});break
  case 'K08R':for(let j=0;j<5;j++)after(.6+j*1.05,()=>{cast(0)});break
  }
  world.flush()
 }
 get time(){return this.world.time}
 change(step){this.reset(reels[(reels.indexOf(this.key)+reels.length+step)%reels.length])}
 choose(group){
  const page=decks[(group+decks.length)%decks.length]
  this.reset(page[Math.min(page.length-1,this.index)])
 }
 command(code){
  switch(code){
  case 'ArrowLeft':this.change(-1);break
  case 'ArrowRight':this.change(1);break
  case 'ArrowUp':this.choose(this.group-1);break
  case 'ArrowDown':this.choose(this.group+1);break
  case 'Space':this.paused=!this.paused;break
  case 'KeyX':this.slow=this.slow===1?.42:1;break
  case 'KeyH':this.clean=!this.clean;break
  case 'KeyR':case 'Enter':this.reset();break
  default:if(/^Digit[1-9]$/.test(code))this.choose(+code.slice(-1)-1)
  }
 }
 advance(dt){
  this.elapsed+=dt
  this.bank+=dt
  while(this.bank>=frameDt){this.bank-=frameDt;this.world.tick()}
  const f=this.world.snapshot(this.actor)
  f.points=[];f.interact=null;f.objective=null
  f.units.forEach(u=>{if(u.dummy){u.aggressive=false;u.name='演武甲胄'}})
  this.world.flush()
  return f
 }
}
/** What a skill feeds on is laid out before it is shown. */
function ready(p,v,key,b){
 if(/^K07[WX]$/.test(key))p.stack=5
 if(key==='K08W')kindle(b,p,v,2.4)
 if(key==='K09W'||key==='K09X')p.state.stakes=[-.3,.1,.5].map(a=>{const o=step(v,a*6,22);return {...o,until:b.t+9,f:b.field('bell',o,10,9,'#ffe08a',{what:'stake',by:p.id}).id}}),p.stack=3
 if(key==='K01E'){const o=step(v,1.2,20);const f=b.field('bell',o,15,8,'#ff6a3a',{what:'shield',by:p.id});p.state.thrown={until:b.t+8,x:o.x,y:o.y,f:f.id}}
}
