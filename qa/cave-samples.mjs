import {Game} from '../src/game.js'
import {createProfile,required} from '../src/loot.js'
import {step,dir,seedRng} from '../src/core.js'
import assert from 'node:assert/strict'
export const scenes={ballast:75,tally:74,lamplighter:72,icecutter:78,mender:86,carver:76,prior:80,nightwatch:83,breach:79,inhale:79}
export function pack(kind){
 const w=new Game({preview:true,rng:seedRng(246)}),d=createProfile(1,false,'龙骁')
 d.xp=required(40);d.card=1e15
 const p=w.join(d,'龙骁')
 w.travel(p,scenes[kind])
 const g=p.scene,ice=scenes[kind]===79
 const foe=g.mobs.find(q=>ice?q.sig==='breach':q.sig===kind||q.kind===kind)
 assert(foe,kind)
 g.mobs=[foe]
 Object.assign(p,step(foe,-1.46,kind==='tally'?25:kind==='nightwatch'?38:52),{attackAt:100})
 p.a=dir(p,foe)
 Object.assign(foe,{aggro:p.id,attackAt:0,affix:null,a:dir(foe,p),sigAt:0,tolls:kind==='inhale'?1:0})
 w.flush()
 if(ice)assert(g.signature(foe,p))
 else if(kind!=='ballast')g.tickMob(foe,1/30)
 const marks=structuredClone(g.threats),h=marks[0],f=w.snapshot(p)
 f.units=f.units.filter(q=>q.id===p.id||q.id===foe.id)
 f.me=f.units.find(q=>q.id===p.id);f.events=[];f.fields=[];f.points=[];f.mail=[]
 if(kind==='ballast')return {f,kind}
 assert(h,kind)
 let events=[]
 for(let i=0;i<75&&!events.length;i++){
  w.tick();events=g.fxQueue.filter(e=>e.mob);w.flush()
 }
 assert.equal(events.length,marks.length,kind)
 return {f,kind,h,marks,events}
}
