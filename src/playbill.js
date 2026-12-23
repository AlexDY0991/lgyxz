/**
 * Replays run in an isolated Game, with the real damage and casting code.
 * No browser storage, no room connection and no permanent rewards.
 */
import {Game,frameDt} from './game.js'
import {playable,heroes,learned,mastery,skills,dir,step,seedRng} from './core.js'
import {createProfile} from './loot.js'

export const decks=playable.map(n=>[heroes[n-1].passiveSkill,...heroes[n-1].skills,...mastery(heroes[n-1])].map(sk=>sk.id))
decks.push(learned.map(s=>s.id))
export const reels=decks.flat()
/** Own skills can be rehearsed by link before their level opens. */
export const staged=key=>reels.includes(key)||key?.[3]==='X'&&!!skills[key]
const hold={H12P:4,H13P:4,H13W:3.6,H13R:5.4,H09P:4.6,H09R:3.6,H10P:3.6,H10E:4.6,H10R:3,H11P:3.4,H11R:5.6,H08P:6,H08W:3,H08R:5.2,H01P:3,H01W:3.3,H01R:6.56,H02P:5.42,H02R:3.25,H02E:4,H04R:5.1,H04E:4,H05P:4.6,H05R:6.24,
 H05W:5.61,H06W:4.56,H06P:4.2,H06R:7.21,H07P:4.5,H07W:4.3,H07R:7.05,F01:3.44,F02:2.89,F03:5.68,B04:3.36,
 H01X:3.6,H02X:4,H04X:2.8,H07X:5,H08X:4.4,H09X:3.2,H10X:4.6,H11X:3.4,H13X:5}
const ages={H12P:2.45,H12Q:.2,H12W:.45,H12E:.22,H12R:.32,H13P:1,H13Q:.38,H13W:.42,H13E:.35,H13R:1.3,H09P:3.2,H09Q:.2,H09W:.5,H09E:.2,H09R:.4,H10P:1.2,H10Q:.3,H10W:.4,H10E:.5,H10R:.5,H11P:2,H11Q:.3,H11W:.4,H11E:.3,H11R:.5,H08P:.5,H08Q:.3,H08W:.9,H08E:.4,H08R:.6,H01P:.96,H01Q:.32,H01W:.55,H01E:.19,H01R:.49,H02P:3.76,H02Q:.2,H02W:1,H02E:.17,H02R:.47,
 H03P:.76,H03Q:.39,H03W:.27,H03E:.2,H03R:.65,H04P:.39,H04Q:.43,H04W:.32,H04E:.62,H04R:.31,H05P:2.55,H05Q:.14,H05W:.4,H05E:.46,H05R:.94,
 H06P:.82,H06Q:.32,H06W:.51,H06E:.15,H06R:.57,H07P:2.87,H07Q:.29,H07W:.43,H07E:.36,H07R:.57,F01:.47,F02:.36,F03:.48,F04:.39,
 B01:.49,B02:.95,B03:.28,B04:.86,
 H01X:.7,H02X:.6,H03X:.24,H04X:.2,H07X:.35,H08X:.8,H09X:1.35,H10X:1.1,H11X:.75,H12X:.5,H13X:1.7}
const temp={F01:1,F02:7,F03:4,F04:4,B01:3,B02:2,B03:4,B04:4}
const close=['H08P','H12P','H12Q','H12W','H12R','H01P','H01W','H03P','H03W','H03Q','H01Q','F01','F02','H01R','H07R','H04E','H05W','H11P','H11Q','H11W','H11E','H11R']
/** Rehearsals with a friend on stage: who, and where from the hero (turn, distance). */
const guest={H01X:[9,3,52],H02X:[9,2.2,48],H04X:[9,-1.2,120],H08X:[9,2.6,34],H10X:[1,1.5,62],H11X:[9,.5,70],H13X:[1,2.4,52]}
export class Playbill{
 constructor(key){
  this.paused=false;this.slow=1;this.clean=false;this.reset(key)
 }
 reset(key=this.key){
  this.key=staged(key)?key:'H01R'
  key=this.key
  const group=this.group=decks.findIndex(l=>l.includes(key)||l[0].slice(0,3)===key.slice(0,3))
  const hero=group===playable.length?temp[key]:playable[group]
  this.page=decks[group].includes(key)?decks[group]:decks[group].concat(key);this.index=this.page.indexOf(key)
  this.info=skills[key];this.hero=hero
  this.duration=hold[key]||2.68
  this.highlight=.39+ages[key];this.elapsed=0;this.bank=0;this.paused=false
  this.clean=false;this.raised=false
  const world=this.world=new Game({rng:seedRng(948)}),p=this.actor=world.join(createProfile(hero,true))
  p.scene.leave(p)
  const b=world.scene(7)
  const range=close.includes(key)?(key==='H01P'?24:44):key==='H02P'||key==='H09P'?119:key==='H07P'?190:
   ['H02R','H02Q','H04R','H05Q','H09Q','H10Q','B03'].includes(key)?116:key==='B01'?72:83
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
  if(!['H01P','H03P','H03W','H05P','H06P','H02P'].includes(key)){
   const narrow=key==='H02Q'?16:24
   add(narrow,origin+1.54);add(narrow,origin-1.54)
  }
  if(hero===6)b.pet(p,'wolf',step(p,1.15,24))
  p.a=dir(p,v);p.invuln=0;p.hp=p.mhp*.64
  p.attackAt=Number.MAX_VALUE;p.mail=[]
  this.focus={x:key==='H07R'?426:441,y:292,dx:0,dy:
   key==='B04'?-28:['H02R','H02P','H05R'].includes(key)?-15:key==='H07R'?14:2}
  this.width=['B04','H07R','H04R'].includes(key)?393:349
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
  if(!key.endsWith('P'))after(0,()=>cast(i))
  switch(key){
  case 'H01P':
   after(0,()=>cast(1));after(.42,incoming);after(.78,strike);break
  case 'H01W':case 'F01':after(.6,incoming);break
  case 'H03W':after(.46,incoming);break
  case 'H12P':case 'H02P':case 'H05P':
   for(let j=0;j<3;j++)after(j*1.1,strike)
   if(hero===2)after(3.3,()=>cast(3))
   break
  case 'H03P':
   after(0,()=>b.dodge(p,step(p,origin+.59,41)));after(.13,incoming);after(.52,()=>cast(0));break
  case 'H04P':after(0,()=>cast(0));break
  case 'H13P':case 'H06P':after(0,()=>{p.target=v.id});break
  case 'H07P':
   after(0,()=>{p.route=b.grid.path(p,v)})
   after(2.55,()=>{p.route=null;cast(0)})
   break
  case 'H02W':case 'B02':after(.8,()=>cast(0));break
  case 'H08P':for(let j=0;j<3;j++)after(.55+j*.42,incoming);break
  case 'H09P':for(let j=0;j<3;j++)after(j*1.1,strike);break
  case 'H09E':after(.55,strike);break
  case 'H09R':for(let j=0;j<5;j++)after(.4+j*.56,strike);break
  case 'H10P':after(0,strike);break
  case 'H11P':for(let j=0;j<5;j++)after(j*.3,incoming);after(1.75,strike);break
  case 'H11W':case 'H11E':after(.5,incoming);break
  case 'H01X':for(let j=0;j<3;j++)after(.6+j*.7,()=>incoming(pal));break
  case 'H02X':for(let j=0;j<4;j++)after(.5+j*.8,()=>{strike();strike(pal)});break
  case 'H03X':v.stagger=9;break
  case 'H04X':case 'H10X':case 'H13X':if(key==='H10X')for(let j=1;j<3;j++)after(j*1.3,()=>b.heal(p,pal,p.stat.power));break
  case 'H07X':after(2.3,()=>{p.cool={};cast(i)});break
  case 'H08X':after(.5,()=>{for(const u of [p,pal])u.route=b.grid.path(u,step(p,origin,130))});break
  case 'H11X':after(1.1,()=>{pal.hp=pal.mhp;v.dummy=false;b.hurt(pal,v,.5);v.dummy=true});break
  case 'H12X':after(.4,incoming);break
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
