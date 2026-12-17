import {Game} from '../src/game.js'
import {UI} from '../src/ui/ui.js'
import {Media} from '../src/ui/base.js'
import {createProfile,settle} from '../src/loot.js'
import {zones} from '../src/world.js'
const canvas=document.createElement('canvas')
const assets=new Media()
const app={settings:{control:'wasd',motion:true,map:true,hints:true,zoom:352,quality:'high',numbers:true,sound:false,ring:false},saved:()=>null,playTime:4,send:c=>game.send(p,c)}
const ui=new UI(app,canvas,assets)
ui.resize(1370,790,1);await assets.start();await assets.load('land01')
let game=new Game(),p=game.join(createProfile(2,true))
ui.present('play')
const snap=()=>{ui.frame=game.snapshot(p);ui.profile=p.data;game.flush()}
snap()
async function shot(name){
 if(window.tests.length&&!window.tests.includes(name))return
 ui.draw(32)
 await Promise.all(Object.values(assets.loading))
 ui.draw(32)
 let output=document.createElement('canvas')
 output.width=canvas.width;output.height=canvas.height;let g=output.getContext('2d')
 g.drawImage(assets.get('land01'),0,0,output.width,output.height)
 g.drawImage(canvas,0,0)
 await fetch('/cap-'+name,{method:'POST',body:await new Promise(r=>output.toBlob(r,'image/jpeg',.95))})
}
for(let name of ['skills','bag','wish','map','camp','party','settings','shop','codex']){
 ui.close();ui.open(name)
 await shot(name)
 if(name==='bag'){
  ui.inv.uid=9;await shot('legend');ui.inv.forge=true;await shot('reforge')
 }
 if(name==='map'){ui.mapAt=13;await shot('clockmap')}
 if(name==='codex')for(let i=1;i<=6;i++){ui.page=i;await shot('page'+i)}
}
ui.close();ui.ask('要离开这里吗？','正在冒险',()=>{})
await shot('confirm')
ui.close();game.travel(p,11,true,6);snap();ui.open('party');await shot('seven')
ui.close();ui.frame.zone=3;ui.frame.clear=true;ui.frame.rewards=settle(p.data,2,()=>.001,419);ui.frame.rewards.learned='B03'
ui.open('victory');await shot('victory')
ui.close();ui.present('home');ui.choose(false);ui.selectedSkill=0;await shot('choose')
console.log(assets.bad)
if(assets.bad.length>0)throw Error('Missing '+assets.bad)
await fetch('/ok')
