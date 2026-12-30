/** Everything that is not needed before the 3D view: the floors of the runs,
 * the duelling grounds, the caves and the night layers. The page loads this
 * as a part together with terrain.js; the rules (game.js) read it directly. */
import {zones,bands,layers,layerId,nav,packLevels,surveyor} from './world.js'
import {dungeonMaps} from './dungeons.js'
import {frontier} from './frontier.js'
import {caves,mouths} from './caves.js'

/* Dungeon approaches and middle floors: clear every foe, beat the floor's
 * lieutenant, then the exit opens. */
const chief=(id,x,y,name,hp,...enemies)=>({...surveyor.pack(id,x,y,...enemies),chief:{name,hp}})
const tools={...surveyor,zones,chief}
dungeonMaps(tools)
frontier(tools)
/* The caves under the grounds: floors of their own, with their own picture.
 * `under` is the ground they open from; no tab on the travel map. */
for(const [id,{band,...c}] of Object.entries(caves)){
 const top=zones[c.under]
 layers.push(+id)
 zones[id]={id:+id,region:top.region,index:0,place:top.place,dungeon:false,party:false,next:undefined,big:true,w:2700,h:1800,art:+id,ways:[],holes:[],...c}
 bands[id]=band
}
for(const [id,list] of Object.entries(mouths))zones[id].points.push(...list.map(q=>({...q,...nav(+id).nearest(q.x,q.y)})))
for(const id of Object.keys(caves)){const z=zones[id],king='king'+id;if(z.packs.some(g=>g.id===king))packLevels(z)[king]=bands[id][1]}
/* 长夜: each large field once more, after dark. The same picture under another
 * light, other foes, and one floor only. */
const night=[.4,.45,.68]
const nights={
 40:[[27,30],{shell:'drowned',spark:'lantern',miner:'echoes',shard:'skiff',drowned:'echoes',echoes:'drowned',lantern:'skiff',skiff:'shard',crystal:'verger',dial:'upstream',upstream:'verger',verger:'dial'}],
 52:[[34,36],{snowmoss:'mourner',frostwolf:'hanger',snowmoth:'patron',frozen:'mourner',hanger:'patron',icecrab:'frozen',burier:'icelk',icelk:'burier',patron:'frostwolf',mourner:'hanger'}],
 53:[[38,40],{sandmoss:'goldbug',fennec:'hawker',goldbug:'buyer',sander:'hawker',buyer:'sandray',brasscrab:'sander',sandray:'fennec',dunelk:'hourguard',hourguard:'dunelk',hawker:'buyer'}]}
for(const [b,[band,sub]] of Object.entries(nights)){
 const base=+b,z=zones[base],id=layerId(base,3),grid=nav(base)
 const far=z.points.find(q=>q.id==='campfire'+({40:'',52:2,53:3})[base]),gate=grid.nearest(far.x+70,far.y+34),back=grid.nearest(z.spawn[0]+40,z.spawn[1]-20)
 z.points.push({id:'night',name:'走进长夜',x:gate.x,y:gate.y,kind:'gate',value:id,portal:true,depths:true})
 zones[id]={...z,id,name:z.name+' · 长夜',mood:'fire',dark:night,fire:z.points.filter(q=>q.id.startsWith('campfire')).map(q=>[q.x,q.y-6,150,.75]),art:base,depth:3,base,minLevel:band[0]-1,
  subtitle:'天彻底黑了。这里的怪物只在长夜里出没。',sites:z.sites,
  points:[...z.points.filter(q=>q.kind==='chest').map(q=>({...q})),{id:'up',name:'回到'+z.name,x:back.x,y:back.y,kind:'gate',value:base,portal:true}],
  packs:z.packs.filter(g=>!g.chief).map(g=>({...g,enemies:g.enemies.map(e=>sub[e]||e)})),packLevels:null,next:undefined}
 bands[id]=band;layers.push(id)
}
