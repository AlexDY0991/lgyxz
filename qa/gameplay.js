import {Game} from '../src/game.js'
import {Theatre} from '../src/terrain.js'
import {HUD} from '../src/ui/hud.js'
import {Media} from '../src/ui/base.js'
import {createProfile} from '../src/loot.js'
import {zones} from '../src/world.js'
import {seedRng} from '../src/core.js'
function canvas(){const c=document.createElement('canvas'); c.style.position='absolute';c.style.inset=0;document.body.append(c);return c}
const stage=canvas(),vfx=canvas(),interfaceCanvas=canvas(),renderer=new Theatre(stage,vfx)
const W=1500,H=910
const assets=new Media()
const app={settings:{control:'wasd',motion:true,map:true,hints:true},saved:()=>null,playTime:4}
const ui=new HUD(app,interfaceCanvas,assets)
ui.active=true;ui.screen='play';ui.resize(W,H,1);renderer.resize(W,H,1)
let game=new Game({rng:seedRng(772)}),p=game.join(createProfile(1)),frame,lastScene
async function shot(name,zoom=352,opts={}){
 const frame=game.snapshot(p)
 ui.frame=frame;ui.profile=frame.data
 const focus=opts.focus||frame.me
 renderer.targetWidth=zoom
 if(p.scene!==lastScene){await renderer.setZone(p.scene.z,focus);lastScene=p.scene}
 ui.g.clearRect(0,0,ui.W,ui.H);ui.hud()
 await Promise.all(Object.values(assets.loading))
 for(let e of frame.events.slice(-15))if(opts.fx)renderer.event(e)
 for(let i=0;i<4;i++)renderer.draw(frame,focus,1/30,true)
 ui.time=4;ui.g.clearRect(0,0,ui.W,ui.H);ui.hud()
 const buffer=document.createElement('canvas');buffer.width=W;buffer.height=H
 const g=buffer.getContext('2d')
 for(let c of [stage,vfx,interfaceCanvas])g.drawImage(c,0,0,W,H)
 await fetch('/cap-'+name,{method:'POST',body:await new Promise(r=>buffer.toBlob(r,'image/jpeg',.97))})
 game.flush()
}
let sim=(n,keep=false)=>{for(let i=0;i<n;i++){game.tick();if(!keep)game.flush()}}
sim(54)
await shot('opening')
app.playTime=44
game.send(p,{op:'go',id:p.scene.mobs[0].id})
sim(50)
game.send(p,{op:'cast',i:0,x:390,y:352})
sim(3,true)
await shot('attack',363,{fx:true})
game=new Game({rng:seedRng(776)});p=game.join(createProfile(1,true))
for(let n of [8,2,5,9,10,11,13,3,12,14,7,6,4]){
 if(window.tests.length&&!window.tests.includes(String(n)))continue
 const scene=zones[n]
 if(!scene.dungeon)game.travel(p,n)
 else if(scene.party)game.travel(p,scene.region==='M1'?11:12,true,3)
 else game.travel(p,scene.region==='S1'?9:10)
 if(p.scene.z.id!==n){
  const g=p.scene,s=game.scene(n,g.run)
  for(let a of [...g.players]){g.leave(a);s.enter(a)}
 }
 sim(42)
 if(scene.center){
  const b=p.scene
  b.mobs=[]
  let [x,y]=scene.center
  for(let [i,u] of b.players.entries())Object.assign(u,b.grid.nearest(x+17+(i-1.5)*41,y+78+(i%2)*23))
  b.summon(p);sim(49)
  if(n===3)sim(44)
  if(b.players.length>=2)game.send(p,{op:'cast',i:3,x,y})
  await shot('loc'+n,430,{focus:{x:x+18,y:y+51},fx:true})
 }else {
  if(n===8)Object.assign(p,{x:342,y:397})
  if(n===14)Object.assign(p,{x:142,y:407})
  await shot('loc'+n,384)
 }
}
await fetch('/ok')
