/** Use server-generated bodies and cast shapes on the actual hold maps.
 * Fixed camera, blocking, lamps and timeline for art review only. */
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {launch,execGame} from './browser.mjs'
import {startHost} from '../server.mjs'
import {Game} from '../src/game.js'
import {createProfile,required} from '../src/loot.js'
import {dir,seedRng} from '../src/core.js'
const folder=process.argv[2],movie=!!process.env.MOVIE,quick=!!process.env.QUICK
const fps=16
fs.mkdirSync(folder,{recursive:true})
function cast(zone){
 const w=new Game({preview:true,rng:seedRng(246)}),d=createProfile(1,false,'龙骁')
 d.xp=required(24);d.card=1e15
 const p=w.join(d,'龙骁')
 w.travel(p,zone)
 const g=p.scene,chief=zone===75
 // Some only come at night or once: set one down where another stands.
 const find=()=>g.mobs.find(q=>chief?q.sig==='ballast':process.env.FOE==='king'?q.chief:q.kind===(process.env.FOE||'sailor'))
 if(!find()){const at=g.mobs.find(q=>!q.chief);g.spawnPack({id:'shot',x:at.x,y:at.y,enemies:[process.env.FOE]});at.x=-900}
 const foe=find()
 const {x,y}=foe
 Object.assign(p,{x:x-(chief?64:42),y:y+(chief?23:13)})
 p.a=dir(p,foe);foe.a=-.49
 const f=w.snapshot(p)
 f.units=f.units.filter(q=>q.id===p.id||q.id===foe.id)
 f.threats=[];f.events=[];f.points=[];f.fields=[];f.mail=[];f.me=f.units.find(q=>q.id===p.id)
 const enemy=f.units.find(q=>q.id===foe.id)
 const shots=[]
 if(chief)for(let i=0;i<2;i++){
  g.threats.length=0;Object.assign(foe,{sigAt:0,attackAt:0,swing:null,stagger:0})
  assert(g.signature(foe,p))
  shots.push(structuredClone(g.threats.find(h=>h.source===foe.id)))
 }
 return {f,shots,enemy,chief}
}
const host=await startHost({file:':memory:',host:'127.0.0.1',port:0}),browser=await launch()
try{
 const {page,errors}=await execGame(browser,host.url+'/?qa&isles&xmas=0',852,392,
  "window.LONGGE_MOBILE=true;localStorage.setItem('longge.chimes.v3.config',JSON.stringify({quality:'high',sound:false,music:false}))")
 page.setDefaultTimeout(100000)
 await page.waitForFunction(()=>qaGame.ui.screen==='home')
 for(const zone of +process.env.ZONE>75||+process.env.ZONE<74?[+process.env.ZONE]:[74,75]){
  if(process.env.ZONE&&+process.env.ZONE!==zone)continue
  const pack=cast(zone)
  const meta=await page.evaluate(async({f,enemy,chief,shots,fps,bare})=>{
   const a=qaGame,u=a.ui
   a.drawing=false;a.tale=async()=>{};u.profile=f.data
   a.frame=u.frame=f;await a.swap(f)
   const e=a.engine,v=e.detail
   if(e.zone?.id!==f.zone)throw Error('missing cave '+f.zone)
   const fx=f.units.find(q=>q.id===enemy.id),hero=f.me
   const focus={x:fx.x-(chief?22:18),y:fx.y-(chief?6:0)}
   const c=document.createElement('canvas'),g=c.getContext('2d')
   const close=chief?209:149
   e.shake=false;e.clock=3;e.targetWidth=close;e.strained=false
   v.reset(e.zone);v.hidden=v.hideText=v.hideNames=true;v.reduced=false;v.liveTime=null
   const lights=e.fires
   c.width=innerWidth*devicePixelRatio;c.height=innerHeight*devicePixelRatio
   const home={x:fx.x,y:fx.y},start={x:hero.x,y:hero.y,a:hero.a}
   const heroBody=f.units.find(q=>q.id===hero.id)
   window.take=(kind,t=0,evade=false)=>{
    const clip=kind==='ring'||kind==='line',at=kind==='line'?1:0
    const h=clip?shots[at]:null
    const dusk=kind==='dark'
    e.targetWidth=kind==='phone'?a.settings.zoom:clip?352:close
    e.lightsAt=e.clock
    e.room=(f.boss?1.36:1)*(e.zone.under?1.3:1)
    e.fires=dusk?[]:[[fx.x-11,fx.y+14,30,.42],...lights]
    f.tone=dusk?[.41,.54,.72]:undefined
    f.threats=[];f.t=t
    Object.assign(fx,home,{a:-.49,phase:0,speed:0,pose:'',dead:false})
    Object.assign(hero,start,{speed:0})
    if(evade&&h){
     // Block a sample dodge for the silent replay. Do not change the cast.
     const k=Math.min(1,Math.max(0,(t-(at?.52:.78))/.61))
     const angle=start.a-(at?Math.PI/2:0)
     hero.x+=Math.sin(angle)*k*44
     hero.y+=Math.cos(angle)*k*44*.676
     if(k>0&&k<1){hero.speed=72;hero.a=angle}
    }
    Object.assign(heroBody,hero)
    if(h){
     const duration=h.end-h.start
     if(t<duration){fx.pose='wind';fx.phase=t/duration;f.threats=[h]}
     else if(t<duration+.43){fx.pose='slam';fx.phase=(t-duration)/.43}
     if(at)fx.a=Math.atan2(h.to.x-h.x,(h.to.y-h.y)/.676)
    }else if(kind==='walk'){
     const k=Math.min(1,t/.85)
     fx.x+=15*(1-k);fx.y-=12*(1-k)
     if(t<.85)fx.speed=34
     else if(t<1.53){fx.pose='wind';fx.phase=(t-.85)/.68}
     else if(t<1.96){fx.pose='slam';fx.phase=(t-1.53)/.43}
     else if(t>2.16)fx.dead=true
    }
    e.draw(f,at?{x:(h.x+h.to.x)/2,y:(h.y+h.to.y)/2-12}:focus,1/fps,true)
    for(const source of [document.getElementById('stage'),v.canvas])g.drawImage(source,0,0,c.width,c.height)
    if(e.gpu.getContext().getError())throw Error('WebGL')
    return c.toDataURL('image/jpeg',.96).split(',')[1]
   }
   take('lamp')
   await Promise.all([...e.tiles.values()].map(q=>q.promise))
   // The painted body comes down the wire after the first look at it.
   for(let i=0;i<(bare?4:60)&&!e.actors.get(enemy.id).painted;i++){await new Promise(go=>setTimeout(go,250));e.clock+=3;take('lamp')}
   if(!e.actors.get(enemy.id).painted&&!bare)throw Error('no painted body')
   const actor=e.actors.get(enemy.id)
   return [e.zone.id,actor.mesh.geometry.index.count/3,!!e.actors.get(hero.id).painted,a.settings.zoom]
  },{...pack,fps,bare:!!process.env.BARE})
  console.log(meta)
  assert(meta[1]>(process.env.BARE?900:3500)&&meta[1]<(zone===74&&!process.env.FOE?8000:16000)&&meta[2])
  const capture=async(kind,t,path)=>{
   const data=await page.evaluate(([k,t,m])=>take(k,t,m),[kind,t,movie])
   fs.writeFileSync(folder+'/'+path+'.jpg',Buffer.from(data,'base64'))
  }
  if(movie){
   for(const [kind,n] of zone===74?[['walk',58]]:[['ring',41],['line',34]]){
    fs.mkdirSync(folder+'/'+kind,{recursive:true})
    for(let i=0;i<n;i++)await capture(kind,i/fps,kind+'/'+String(i).padStart(3,'0'))
   }
  }else{
   for(const kind of quick?['lamp']:['lamp','dark','phone'])await capture(kind,0,zone+'-'+kind)
   // FOE=tally, HITS=1 (ZONE=72 FOE=hollow or lamplighter for the mine): his wind-up and his blow, without the server's warning.
   if(zone!==75&&process.env.HITS)for(const t of [1.2,1.5,1.62,1.8])await capture('walk',t,'walk-'+t)
   if(zone===75&&!quick)for(const [kind,t] of [['ring',1.44],['ring',2.02],['line',1.25],['line',1.58]])await capture(kind,t,kind+'-'+t)
  }
 }
 assert.deepEqual(errors,[])
}finally{await browser.close();await host.close()}
