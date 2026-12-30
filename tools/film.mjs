/** Draws a film without playing it.
 *   node tools/film.mjs stills out.jpg 1,4,8.5     a contact sheet
 *   node tools/film.mjs sound out.pcm             44.1 kHz stereo, 16 bit
 *   node tools/film.mjs video out.mp4 [fps]        the whole film with sound (needs ffmpeg)
 * A last word names the film: prologue (default), ebb, watch, keeper, dawn, snow,
 * inn, mute, thaw, dune, peddler, sands or eighth.
 * TONGUE=en before the command draws it in English.
 */
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import os from 'node:os'
import {spawnSync} from 'node:child_process'
import {chromium} from 'playwright';import sharp from 'sharp';import {build} from 'esbuild'
const root=path.resolve(import.meta.dirname,'..'),[,,mode='stills',out='film.jpg',arg='',name='prologue']=process.argv
const code=(await build({stdin:{resolveDir:root+'/src',contents:`
import {Film} from './film.js';import * as reels from './showreel.js';import {studio} from './films/score.js'
${process.env.TONGUE==='en'?"import {speak} from './tongue.js';await speak('en',class{lines(){}para(){}})":''}
let film;const reel=reels['${name}']
const still=src=>new Promise((y,n)=>{const i=new Image();i.onload=()=>y(i);i.onerror=n;i.src=src})
const frames=async key=>{const n=clips[key];if(!n)return null;const cache=new Map();return {at(t){const i=Math.max(0,Math.min(n-1,Math.floor(t*24)));return cache.get(i)},async ready(t){const i=Math.max(0,Math.min(n-1,Math.floor(t*24)));if(!cache.has(i)){if(cache.size>4)cache.clear();cache.set(i,await still('/clip/'+key+'/'+i+'.jpg'))}}}}
window.length=reel.length
window.open_=async(w,h)=>{film=new Film(document.body,{...reel,capture:true,sharp:1,frames},w,h,1);await film.load()}
window.frame=async(t,q=.9)=>{for(const s of reel.shots)if(s.clip&&t>=s.at&&t<=s.at+s.len)await film.clips.get(s.clip)?.ready((s.from||0)+t-s.at);film.draw(t);const c=document.createElement('canvas');c.width=film.W;c.height=film.H;const g=c.getContext('2d');g.drawImage(film.canvas,0,0,film.W,film.H);g.drawImage(film.over,0,0);return c.toDataURL('image/jpeg',q)}
window.sound=async()=>{
 const c=new OfflineAudioContext(2,Math.ceil(reel.length*44100),44100),load=async k=>k&&c.decodeAudioData(await (await fetch('/public/audio/'+k+'.mp3')).arrayBuffer()),music=await load(reel.music)
 const scene=reel.shots.some(s=>clips[s.clip])&&await load(reel.scene)
 reel.score(studio(c,c.destination),0,{music,scene});const b=await c.startRendering(),n=b.length,a=new Int16Array(n*2);let top=0
 for(let ch=0;ch<2;ch++){const d=b.getChannelData(ch);for(let i=0;i<n;i++){top=Math.max(top,Math.abs(d[i]));a[i*2+ch]=Math.max(-1,Math.min(1,d[i]*.9))*32767}}
 const u=new Uint8Array(a.buffer);let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode(...u.subarray(i,i+32768));return [btoa(s),top]}
window.ready=true`},bundle:true,format:'esm',loader:{'.txt':'text'},write:false})).outputFiles[0].text
// Clips are taken apart into frames, so a drawn second is always exact.
const reelDir=fs.mkdtempSync(path.join(os.tmpdir(),'clips-')),clips={}
for(const f of fs.existsSync(root+'/public/film')?fs.readdirSync(root+'/public/film'):[]){const k=path.parse(f).name;fs.mkdirSync(reelDir+'/'+k);if(!spawnSync('ffmpeg',['-v','error','-i',root+'/public/film/'+f,'-q:v','2','-start_number','0',reelDir+'/'+k+'/%d.jpg']).status)clips[k]=fs.readdirSync(reelDir+'/'+k).length}
const types={'.webp':'image/webp','.mp3':'audio/mpeg','.woff2':'font/woff2'}
const page0='<meta charset=utf-8><style>@font-face{font-family:LonggeSerif;src:url(/public/fonts/serif.woff2);font-weight:600}@font-face{font-family:Cinzel;src:url(/public/fonts/cinzel.woff2);font-weight:600}body{margin:0;background:#000}canvas{position:fixed;left:0;top:0}</style><body><script>window.clips='+JSON.stringify(clips)+'</script><script type=module src=/film.js></script>'
const server=http.createServer((q,r)=>{
 const u=decodeURIComponent(q.url.split('?')[0]),f=path.join(root,u)
 if(u==='/'){r.setHeader('content-type','text/html');return r.end(page0)}
 if(u==='/film.js'){r.setHeader('content-type','text/javascript');return r.end(code)}
 if(u.startsWith('/public/')&&f.startsWith(root+'/public/')&&fs.existsSync(f)){r.setHeader('content-type',types[path.extname(f)]||'application/octet-stream');return fs.createReadStream(f).pipe(r)}
 const c=u.match(/^\/clip\/([a-z0-9]+)\/(\d+)\.jpg$/);if(c&&clips[c[1]]){r.setHeader('content-type','image/jpeg');return fs.createReadStream(reelDir+'/'+c[1]+'/'+c[2]+'.jpg').pipe(r)}
 r.writeHead(404);r.end()
}).listen(0,'127.0.0.1');await new Promise(r=>server.on('listening',r))
const browsers=[],start=async()=>{const b=await chromium.launch({executablePath:process.env.BROWSER_BIN||undefined,executablePath:process.env.BROWSER_BIN||undefined,args:['--enable-unsafe-swiftshader','--mute-audio']});browsers.push(b);return b}
// A browser draws on one thread, so every page gets a browser of its own.
const open=async(w,h)=>{
 const browser=await start(),p=await browser.newPage({viewport:{width:w,height:h}});p.on('pageerror',e=>console.error(e.message));p.on('console',m=>{if(m.type()==='error')console.error(m.text())})
 await p.goto('http://127.0.0.1:'+server.address().port+'/');await p.waitForFunction(()=>window.ready);await p.evaluate(([w,h])=>open_(w,h),[w,h]);return p
}
const bytes=s=>Buffer.from(s.split(',')[1],'base64')
try{
 if(mode==='stills'){
  const list=arg.split(',').map(Number),cols=Math.min(list.length>4?3:2,list.length),w=list.length>4?640:960,h=Math.round(w*.461),p=await open(w,h),cells=[]
  for(const t of list)cells.push(bytes(await p.evaluate(t=>frame(t),t)))
  await sharp({create:{width:w*cols,height:h*Math.ceil(cells.length/cols),channels:3,background:'#000'}}).composite(cells.map((input,i)=>({input,left:i%cols*w,top:Math.floor(i/cols)*h}))).jpeg({quality:88}).toFile(out)
 }else if(mode==='sound'){
  const p=await open(320,148),[pcm,top]=await p.evaluate(()=>sound());fs.writeFileSync(out,Buffer.from(pcm,'base64'));console.log('peak',top.toFixed(2))
 }else{
  const fps=Number(arg)||30,w=1280,h=590,dir=fs.mkdtempSync(path.join(os.tmpdir(),'film-')),first=await open(w,h),n=Math.floor(await first.evaluate(()=>window.length)*fps)
  const [pcm,top]=await first.evaluate(()=>sound());fs.writeFileSync(dir+'/a.pcm',Buffer.from(pcm,'base64'));console.log('sound peak',top.toFixed(2),'frames',n)
  let i=0;await Promise.all(Array.from({length:Math.min(4,os.cpus().length)},async(_,j)=>{const p=j?await open(w,h):first;while(i<n){const k=i++;fs.writeFileSync(dir+'/'+String(k).padStart(5,'0')+'.jpg',bytes(await p.evaluate(t=>frame(t,.94),k/fps)))}}))
  const r=spawnSync('ffmpeg',['-y','-v','error','-framerate',String(fps),'-i',dir+'/%05d.jpg','-f','s16le','-ar','44100','-ac','2','-i',dir+'/a.pcm','-c:v','libx264','-preset','medium','-crf','20','-pix_fmt','yuv420p','-c:a','aac','-b:a','160k','-movflags','+faststart','-shortest',out],{stdio:'inherit'})
  fs.rmSync(dir,{recursive:true});if(r.status)process.exitCode=1
 }
}finally{for(const b of browsers)await b.close();server.close();fs.rmSync(reelDir,{recursive:true})}
