/** Draws the trailer without playing it.
 *   node render.mjs stills out.jpg 1,4,8.5 [cols] [scale]
 *   node render.mjs frames outdir from to        frame numbers, 30 a second
 */
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import {createRequire} from 'node:module'
import {build} from 'esbuild'
const need=createRequire('/opt/node22/lib/node_modules/');let chromium;try{({chromium}=need('playwright'))}catch{({chromium}=await import('playwright'))}
const here=import.meta.dirname,root=path.resolve(here,'../..'),cache=process.env.TRAILER_CACHE||root+'/build/trailer'
const [,,mode='stills',out='trailer.jpg',a='0',b='3',c='.5']=process.argv
const code=(await build({entryPoints:[here+'/main.js'],bundle:true,format:'esm',write:false,nodePaths:[root+'/node_modules'],loader:{'.json':'json'}})).outputFiles[0].text
const types={'.webp':'image/webp','.jpg':'image/jpeg','.png':'image/png','.ttf':'font/ttf','.json':'application/json','.bin':'application/octet-stream'}
const page0='<meta charset=utf-8><style>'+['ma-shan-zheng-400:Brush','noto-serif-sc-600:Song','noto-serif-sc-900:SongB','cinzel-600:Cinzel'].map(s=>{const [f,n]=s.split(':');return `@font-face{font-family:${n};src:url(/cache/fonts/${f}.ttf)}`}).join('')+'body{margin:0;background:#000}</style><canvas id=c></canvas><script type=module src=/main.js></script>'
const server=http.createServer((q,r)=>{
 const u=decodeURIComponent(q.url.split('?')[0])
 if(u==='/'){r.setHeader('content-type','text/html');return r.end(page0)}
 if(u==='/main.js'){r.setHeader('content-type','text/javascript');return r.end(code)}
 const f=u.startsWith('/cache/')?path.join(cache,u.slice(7)):u.startsWith('/public/')?path.join(root,u):''
 if(f&&fs.existsSync(f)&&fs.statSync(f).isFile()){r.setHeader('content-type',types[path.extname(f)]||'application/octet-stream');return fs.createReadStream(f).pipe(r)}
 r.writeHead(404);r.end()
}).listen(0,'127.0.0.1');await new Promise(y=>server.on('listening',y))
const br=await chromium.launch({executablePath:process.env.BROWSER_BIN||(fs.existsSync('/opt/pw-browsers/chromium')?'/opt/pw-browsers/chromium':undefined),args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--ignore-gpu-blocklist','--mute-audio']})
const p=await br.newPage({viewport:{width:640,height:360}});p.on('pageerror',e=>console.error('page:',e.message));p.on('console',m=>{const s=m.text();if(m.type()==='error'||s.startsWith('#'))console.error(s.slice(0,1500))})
await p.goto('http://127.0.0.1:'+server.address().port+'/');await p.waitForFunction(()=>window.ready,null,{timeout:60000})
const buf=s=>Buffer.from(s.slice(s.indexOf(',')+1),'base64')
try{
 if(mode==='stills'){
  const list=a.split(',').map(Number),scale=+c;await p.evaluate(([s,l])=>open_(s,l),[scale,list])
  const t0=Date.now(),{default:sharp}=await import('sharp'),cols=Math.min(+b,list.length),cells=[];for(const t of list)cells.push(buf(await p.evaluate(t=>shoot(t,.9),t)))
  const {width:w,height:h}=await sharp(cells[0]).metadata()
  await sharp({create:{width:w*cols,height:h*Math.ceil(cells.length/cols),channels:3,background:'#000'}}).composite(cells.map((input,i)=>({input,left:i%cols*w,top:Math.floor(i/cols)*h}))).jpeg({quality:90}).toFile(out);console.log('ms/frame',Math.round((Date.now()-t0)/list.length))
 }else{
  fs.mkdirSync(out,{recursive:true});await p.evaluate(([f,t])=>open_(1,[f/30,t/30,'range']),[+a,+b]);const t0=Date.now()
  for(let i=+a;i<+b;i++){const f=out+'/'+String(i).padStart(5,'0')+'.jpg';if(fs.existsSync(f)&&!process.env.AGAIN)continue;fs.writeFileSync(f+'.tmp',buf(await p.evaluate(t=>shoot(t,.97),i/30)));fs.renameSync(f+'.tmp',f)}
  console.log(a,b,Math.round((Date.now()-t0)/Math.max(1,b-a)),'ms/frame')
 }
}finally{await br.close();server.close()}
