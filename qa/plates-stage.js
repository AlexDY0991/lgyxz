// Stage for qa/plates.mjs: the real Theatre on synthetic large maps whose
// tiles are borrowed plates, driven by hand. Exposes window.plates.
import {Theatre} from '../src/terrain.js'
const stage=document.querySelector('#stage'),weather=document.querySelector('#weather')
const view=new Theatre(stage,weather)
view.resize(innerWidth,innerHeight,1,'normal')
const frame=(x,y)=>({t:0,units:[{id:1,x,y,a:0,model:'longge',player:true}],me:{id:1,x,y,a:0},points:[],fields:[],threats:[],drops:[]})
const maps={
 big:{id:98,art:98,name:'拼图测试',w:2700,h:1800,mood:'sun',fire:Array.from({length:12},(_,i)=>[200+i*200,300+i*100,14])},
 small:{id:1,art:1,name:'旧图',mood:'sun'},
}
let at={x:100,y:100}
window.plates={
 resize(){view.resize(innerWidth,innerHeight,1,'normal')},
 async zone(name,x,y){at={x,y};await view.setZone(maps[name]??name,at);view.draw(frame(x,y),at,1/60,true)},
 // Walk the camera to (x,y) over a few frames, then let pending tiles land.
 async go(x,y,frames=4){
  at={x,y}
  for(let i=0;i<frames;i++){view.draw(frame(x,y),at,1/60,true);await new Promise(r=>setTimeout(r,30))}
 },
 async settle(ms=4000){
  const end=performance.now()+ms
  while(performance.now()<end){
   view.draw(frame(at.x,at.y),at,1/60,true)
   if(!view.loading&&[...view.tiles.values()].every(t=>t.tex||t.failed)&&view.u.have.value.toArray().some(Boolean))break
   await new Promise(r=>setTimeout(r,50))
  }
  view.draw(frame(at.x,at.y),at,1/60,true)
 },
 state(){
  const u=view.u
  return {planks:[...view.fixtures.objects.values()].filter(o=>o.group==='timber').length,x:view.x,y:view.y,scale:view.scale,big:view.big,loading:view.loading,
   tiles:[...view.tiles.values()].map(t=>t.key.split('_').slice(1).join(',')+(t.tex?'':t.failed?'!':'…')).sort(),
   window:u.tiles.value.toArray(),have:u.have.value.toArray(),size:u.size.value.toArray(),
   fires:view.fires.map(f=>f[0]),overview:!!u.overview.value,image:!!u.image.value}
 }
}
document.title='ready'
