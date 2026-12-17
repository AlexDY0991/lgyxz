import {Playbill,reels} from '../src/playbill.js'
import {Theatre} from '../src/terrain.js'
import {UI} from '../src/ui/ui.js'
import {Media} from '../src/ui/base.js'
import {zones} from '../src/world.js'
import {drawDemo} from '../src/ui/demo.js'
function canvas(){const c=document.createElement('canvas');document.body.append(c);return c}
const back=canvas(),fx=canvas(),hud=canvas(),buffer=canvas(),engine=new Theatre(back,fx)
const app={settings:{motion:true,control:'wasd'},release:()=>{}},assets=new Media()
const ui=new UI(app,hud,assets)
const W=buffer.width=1480,H=buffer.height=864
ui.resize(W,H,1);engine.resize(W,H,1)
ui.present('play');ui.active=true
await assets.start()
engine.targetWidth=331
await engine.setZone(zones[7],{x:440,y:288})
const keys=window.tests.length?window.tests:reels,ctx=buffer.getContext('2d')
for(let id of keys){
 const [key,t]=id.split('-'),d=app.demo=new Playbill(key)
 if(key!==d.key)throw Error('missing '+key)
 engine.targetWidth=d.width;engine.detail.reset(zones[7]);engine.tremor=0
 for(let i=0;i<3;i++)engine.draw(d.advance(0),d.focus,0,true)
 let target=t?+t/100:d.highlight,cast=false,f
 while(d.time<target){
  f=d.advance(1/30)
  for(const e of f.events){
   if(e.type==='cast'&&e.key===key)cast=true
   engine.event(e)
  }
  if(d.time>=target)break
  for(const q of [...engine.detail.fx,...engine.detail.spells.fx]){
   if('age' in q)q.age+=1/30
   else q.t+=1/30
  }
  engine.detail.fx=engine.detail.fx.filter(q=>q.t<q.duration)
  engine.detail.spells.fx=engine.detail.spells.fx.filter(q=>q.age<q.life)
 }
 ui.frame=f;ui.profile=f.data
 drawDemo(ui,d);await Promise.all(Object.values(assets.loading))
 for(let i=0;i<2;i++)engine.draw(f,d.focus,0,true)
 ui.draw(d.time)
 if(!t&&!key.endsWith('P')&&!cast)throw Error('no cast '+key)
 for(const c of [back,fx,hud])ctx.drawImage(c,0,0,W,H)
 await fetch('/cap-vfx'+id,{method:'POST',body:await new Promise(r=>buffer.toBlob(r,'image/jpeg',.962))})
}
if(assets.bad.length)throw Error('images '+assets.bad)
await fetch('/ok')
