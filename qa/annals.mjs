/** 《八钟志》: who tells which page, when, and that it is told only once. */
import {strict as assert} from 'node:assert'
import {existsSync} from 'node:fs'
import {Game} from '../src/game.js'
import {createProfile,required} from '../src/loot.js'
import {readProfile} from '../src/saves.js'
import {zones,closed} from '../src/world.js'
import {NPCS} from '../src/npcs.js'
import {annals,known,pages,waiting,spot,tale} from '../src/annals.js'

const world=(lv,preview=false)=>{
 const w=new Game({online:true});w.preview=preview
 const d=createProfile(1,false,'试镜');d.xp=required(lv);return [w,w.join(d)]
}
/** Walks up to a point and returns what the player is shown. */
const talk=(w,p,zone,id)=>{
 if(p.scene.z.id!==zone)w.travel(p,zone)
 const b=p.scene.points.find(b=>b.id===id);assert(b,id)
 p.x=b.x;p.y=b.y;p.mail.length=0;p.scene.inspect(p,b)
 return p.mail.filter(m=>m.kind==='story'||m.kind==='open')
}
{// Every page can be found: a real person or stone, a picture, one short line.
 assert.equal(annals.length,8)
 for(const a of annals){
  assert(a.where)
  if(a.npc)assert(spot(a)&&NPCS[a.npc],a.title)
  if(a.read)assert(zones[a.zone].points.some(b=>b.id===a.read),a.title)
  assert(a.line&&a.gist&&a.by);assert(a.line.split(/[。？！]/).filter(Boolean).length<=3,a.title)
  assert(existsSync(new URL('../public/annal'+a.id+'.webp',import.meta.url)))
 }
}
{// The page comes first, the service right behind it; next time only the service.
 const [w,p]=world(1)
 assert.equal(tale(p.data,'journey').id,1)
 const [m]=talk(w,p,8,'journey')
 assert.equal(m.page,1);assert.deepEqual(m.then,{which:'map',service:'journey'})
 assert.deepEqual(talk(w,p,8,'journey'),[{kind:'open',which:'map',service:'journey'}])
 // Too early for the librarian and the old smith: straight to business.
 for(const id of ['library','reforge'])assert.equal(talk(w,p,8,id)[0].kind,'open')
 p.data.xp=required(5);assert.equal(talk(w,p,8,'library')[0].page,2)
 p.data.wins[3]=1;assert.equal(talk(w,p,8,'reforge')[0].page,4)
 // Pages of the closed islands are not told yet.
 p.data.xp=required(20);assert.equal(talk(w,p,8,'reforge')[0].kind,'open')
 assert.equal(pages(p.data),3);assert.equal(!!waiting(annals[4]),closed.has('P3'));assert.equal(!!waiting(annals[7]),closed.has('P5'))
 const saved=readProfile(JSON.parse(JSON.stringify(p.data)))
 assert.equal(pages(saved),3)
}
{// The chiselled names are a page of their own, for old saves as well.
 const [,p]=world(20)
 assert(!known(p.data,annals[2]));p.data.seen.push('cut');assert(known(p.data,annals[2]))
}
{// On the islands the old woman tells hers, then just talks.
 const [w,p]=world(20,true)
 const [m]=talk(w,p,40,'granny');assert.equal(m.page,5);assert.equal(m.then,undefined)
 const said=[1,2,3,4].map(()=>talk(w,p,40,'granny')[0].text)
 assert.equal(new Set(said).size,3);assert.equal(said[0],said[3])
}
console.log('PASS annals: 8 pages, told once, kept, islands closed')
