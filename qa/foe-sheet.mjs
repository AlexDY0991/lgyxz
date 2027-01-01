/** A contact sheet of foes, each walked through its own motions: to look at,
 * not a check. node qa/foe-sheet.mjs out.jpg beetle hermit …  (SIDE=1: from
 * the side; SPAN: metres shown) */
import {build} from 'esbuild'
import {readFileSync,writeFileSync,existsSync} from 'node:fs'
import {launch} from './browser.mjs'
import {kings} from '../src/kings.js'
const [out,...kinds]=process.argv.slice(2),S=+process.env.SIZE||230
const cloth=readFileSync('src/terrain.js','utf8').match(/tags=\[([^\]]+)\]/)[1].split(',').map(s=>s.trim().replace(/['"]/g,''))
const pic=n=>{for(const e of ['webp','jpg','png'])if(existsSync('public/'+n+'.'+e))return 'data:image/'+(e==='jpg'?'jpeg':e)+';base64,'+readFileSync('public/'+n+'.'+e).toString('base64');throw Error(n)}
const code=(await build({stdin:{resolveDir:'qa',contents:`
import * as T from 'three'
import {makeActor,setFabric} from '../src/models.js'
import {askBody} from '../src/bodies.js'
import {kings} from '../src/kings.js'
globalThis.sheet=async(kinds,cloth,S,side,span)=>{
 setFabric(await Promise.all(cloth.map(u=>new T.TextureLoader().loadAsync(u))))
 await Promise.all(kinds.map(k=>kings[k]&&askBody(k)))
 const shots=[['idle','',0,0,-.5],['back','',0,0,2.5],['walk','',0,40,-.9],['walk','',0,40,-.9,.17],['wind','wind',.9,0,-.5],['slam','slam',.14,0,-.5],['slam','slam',.5,0,-.5],['dead','dead',0,0,-.5]]
 const r=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});r.setSize(S*shots.length,S*kinds.length);r.setScissorTest(true);r.shadowMap.enabled=true;document.body.append(r.domElement)
 const scene=new T.Scene();scene.background=new T.Color(0x6d6a66);scene.add(new T.HemisphereLight(0xadc7e7,0x433831,1.5))
 const sun=new T.DirectionalLight(0xffdfb9,2.65);sun.position.set(-4,9,6);sun.castShadow=true;scene.add(sun);const rim=new T.DirectionalLight(0xadcaff,1.15);rim.position.set(4,2,-6);scene.add(rim)
 const floor=new T.Mesh(new T.PlaneGeometry(30,30),new T.MeshStandardMaterial({color:0x77736c,roughness:1}));floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;scene.add(floor)
 const cam=new T.OrthographicCamera(-span/2,span/2,span/2,-span/2,.1,60),note=[]
 kinds.forEach((k,row)=>{
  const a=makeActor(k);scene.add(a.space);a.type=k
  shots.forEach(([n,act,ph,speed,yaw,more=0],i)=>{
   const big=a.space.scale.x||1,u={id:1,foe:true,model:k,hp:100,mhp:100,dead:act==='dead',scale:1}
   for(let j=0;j<46;j++)a.pose(side?yaw-1.1:yaw,speed,2+j*.04+more,.04,act==='dead'?'':act,act==='wind'?ph*Math.min(1,j/20):ph,act==='dead',u,0,[])
   cam.position.set(0,7.4+.55*span/2.6,9);cam.lookAt(0,.55*span/2.6,0);r.setViewport(i*S,(kinds.length-1-row)*S,S,S);r.setScissor(i*S,(kinds.length-1-row)*S,S,S);r.render(scene,cam)
  })
  const g=a.mesh.geometry;note.push(k+(a.painted?' painted ':' code ')+g.index.count/3);scene.remove(a.space)
 })
 return note
}`},bundle:true,format:'iife',write:false,charset:'utf8'})).outputFiles[0].text
const files=Object.fromEntries(Object.values(kings).filter(r=>existsSync('public/models/'+r.file+'.glb')).map(r=>['model:'+r.file,'data:model/gltf-binary;base64,'+readFileSync('public/models/'+r.file+'.glb').toString('base64')]))
const browser=await launch()
try{
 const page=await browser.newPage({viewport:{width:S*8,height:S*kinds.length}});page.on('pageerror',e=>console.error(e.stack));page.on('console',m=>{if(m.type()!=='log')console.error(m.text().slice(0,300))})
 await page.addStyleTag({content:'body{margin:0}'});await page.addScriptTag({content:'globalThis.CHIME_FILES='+JSON.stringify(files)});await page.addScriptTag({content:code})
 console.log(await page.evaluate(([k,c,s,side,span])=>sheet(k,c,s,side,span),[kinds,cloth.map(pic),S,!!process.env.SIDE,+process.env.SPAN||2.6]))
 writeFileSync(out,await page.screenshot({type:'jpeg',quality:88}))
}finally{await browser.close()}
