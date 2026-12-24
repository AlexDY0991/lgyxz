/** Photographs a boss model for a film: transparent, lit from behind.
 *   node tools/actor.mjs sheet out.jpg          every pose below, side by side
 *   node tools/actor.mjs cut <name>             public/film<name>.webp
 */
import http from 'node:http';import fs from 'node:fs';import path from 'node:path'
import {chromium} from 'playwright';import sharp from 'sharp';import {build} from 'esbuild'
const root=path.resolve(import.meta.dirname,'..'),[,,mode='sheet',arg='actors.jpg']=process.argv
// eye: height the camera looks from; look: height it looks at; lights are [colour, power, x, y, z].
const RIM=[['#8fbaff',150,-2.8,3.6,-2.6],['#6f9cf0',120,3,3.2,-2.8]]
const poses={
 watch:{type:'watch',yaw:.42,sec:1.2,eye:[0,3.1,6.6],look:[0,1.32,0],fov:32,w:560,h:640,lights:[['#ffb45e',30,1.5,1.7,1.4],...RIM]},
 keeper:{type:'keeper',yaw:3.02,sec:1.2,eye:[0,3.3,7.4],look:[0,1.72,0],fov:36,w:640,h:720,lights:[...RIM,['#ffc46a',14,0,1,3]]},
 host:{type:'host',yaw:.35,sec:1.2,eye:[0,3.0,6.4],look:[0,1.25,0],fov:32,w:560,h:640,lights:[['#ffb45e',34,1.6,1.7,1.6],...RIM]},
 mute:{type:'mute',yaw:-.3,sec:1.2,eye:[0,3.2,7.2],look:[0,1.75,0],fov:40,w:640,h:720,lights:[...RIM,['#bfe3ff',18,.4,1.6,3]]},
 peddler:{type:'buyer',yaw:.4,sec:1.2,eye:[0,3.1,7.0],look:[0,1.5,0],fov:36,w:640,h:720,lights:[['#ffb45e',30,1.6,2.2,1.8],['#7fe0c0',90,-2.8,3.4,-2.6],['#ff9a5c',90,3,3.2,-2.8]]},
 sands:{type:'sands',yaw:-.35,sec:1.2,eye:[0,3.2,7.2],look:[0,1.9,0],fov:42,w:640,h:720,lights:[['#ffd08a',26,-1.2,1.9,2.4],['#ff9a4a',170,-3,3.4,-2.6],['#ffc27a',120,3,3.2,-2.8]]},
 keeperface:{type:'keeper',yaw:-.62,sec:1.2,eye:[0,3.3,7.4],look:[0,1.72,0],fov:36,w:640,h:720,lights:[...RIM,['#ffc46a',14,0,1,3]]}
}
const code=(await build({stdin:{resolveDir:root+'/src',contents:`
import * as T from 'three';import {makeActor,setFabric} from './models.js'
const load=k=>new T.TextureLoader().loadAsync('/public/surface'+k+'.webp')
window.shoot=async o=>{
 if(!window.dressed){setFabric(await Promise.all([0,1,2,3].map(load)));window.dressed=true}
 const r=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});r.setPixelRatio(1);r.setSize(o.w*2,o.h*2,false);r.setClearColor(0,0);r.toneMapping=T.ACESFilmicToneMapping
 const s=new T.Scene(),c=new T.PerspectiveCamera(o.fov,o.w/o.h,.1,50);c.position.set(...o.eye);c.lookAt(...o.look)
 for(const [k,p,x,y,z] of o.lights){const l=new T.PointLight(k,p,0,2);l.position.set(x,y,z);s.add(l)}
 const a=makeActor(o.type);s.add(a.space);for(let i=0;i<30;i++)a.pose(o.yaw,0,o.sec+i*.03,.03,o.action||'',o.phase||0)
 r.render(s,c);const u=r.domElement.toDataURL('image/png');r.dispose();return u
}
window.ready=true`},bundle:true,format:'esm',write:false})).outputFiles[0].text
const server=http.createServer((q,r)=>{
 const u=q.url.split('?')[0],f=path.join(root,u)
 if(u==='/'){r.setHeader('content-type','text/html');return r.end('<script type=module src=/actor.js></script>')}
 if(u==='/actor.js'){r.setHeader('content-type','text/javascript');return r.end(code)}
 if(/^\/public\/\w+\.webp$/.test(u)&&fs.existsSync(f)){r.setHeader('content-type','image/webp');return fs.createReadStream(f).pipe(r)}
 r.writeHead(404);r.end()
}).listen(0,'127.0.0.1');await new Promise(r=>server.on('listening',r))
const browser=await chromium.launch({executablePath:process.env.BROWSER_BIN||undefined,args:['--enable-unsafe-swiftshader']})
try{
 const p=await browser.newPage();p.on('pageerror',e=>console.error(e.message));p.on('console',m=>{if(m.type()==='error')console.error(m.text())})
 await p.goto('http://127.0.0.1:'+server.address().port+'/');await p.waitForFunction(()=>window.ready)
 const shoot=async o=>Buffer.from((await p.evaluate(o=>shoot(o),o)).split(',')[1],'base64')
 if(mode==='sheet'){
  const cells=[];for(const o of Object.values(poses))cells.push(await sharp(await shoot(o)).resize(500,600,{fit:'contain',background:'#0000'}).toBuffer())
  await sharp({create:{width:500*cells.length,height:600,channels:3,background:'#1c2c44'}}).composite(cells.map((input,i)=>({input,left:i*500,top:0}))).jpeg({quality:90}).toFile(arg)
 }else{const o=poses[arg];await sharp(await shoot(o)).resize(o.w,o.h).webp({quality:86,alphaQuality:90}).toFile(root+'/public/film'+arg+'.webp')}
}finally{await browser.close();server.close()}
