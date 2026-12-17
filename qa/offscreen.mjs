/* Local, non-interactive WebGL rendering test. Uses no existing profile. */
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import http from 'node:http'
import {spawn} from 'node:child_process'
import { build } from 'esbuild'
const browser=process.env.BROWSER_BIN||'/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge'
const tmp=fs.mkdtempSync(path.resolve('qa/render-profile-'))
const which=process.argv[2]||'render',args=process.argv.slice(3)
const script=(await build({entryPoints:['qa/'+which+'.js'],bundle:true,platform:'browser',format:'esm',write:false,target:'es2022',loader:{'.html':'text'},banner:{js:'(async()=>{'},footer:{js:'})().catch(e=>window.err(e))'}}).catch(e=>{fs.rmSync(tmp,{recursive:true,force:true});throw e}))
const report=`<html><head><meta name="viewport" content="width=device-width,initial-scale=1"><meta charset="UTF-8"></head><body><script>window.tests=${JSON.stringify(args)};window.err=e=>fetch('/error',{method:'POST',body:''+(e.stack||e)});onerror=(m,u,l,c,e)=>err(e||m);const clog=console.error;console.error=(...a)=>{err(a.join(' '));clog(...a)};</script><script src="/game.js"></script></body></html>`
let child,timeout,done
async function end(rc){
 if(done)return;done=true;clearTimeout(timeout);server.close();child?.kill('SIGTERM')
 setTimeout(()=>{try{fs.rmSync(tmp,{recursive:true,force:true,maxRetries:6})}catch{}process.exit(rc)},1200)
}
const server=http.createServer(async(q,r)=>{
 let a=q.url.slice(1)
 if(a==='game.js'){r.setHeader('Content-type','text/javascript');r.end(script.outputFiles[0].contents)}
 else if(a===''){r.setHeader('Content-type','text/html');r.end(report)}
 else if(/^public\/[a-zA-Z0-9]+\.webp$/.test(a)&&fs.existsSync(a)){r.setHeader('Content-type','image/webp');fs.createReadStream(a).pipe(r)}
 else if(q.method==='POST'){
  let data=[];for await(let d of q)data.push(d);data=Buffer.concat(data)
  if(/^cap-[a-zA-Z0-9-]+$/.test(a)){fs.writeFileSync('qa/'+a+'.jpg',data);console.log('Draw',a)}
  else if(a==='error'){console.error(data.toString().slice(0,3000));setTimeout(()=>end(1),50)}
  else console.log(data.toString().slice(0,2000))
  r.end()
 }else if(a==='ok'){r.end();end(0)}
 else{r.writeHead(404);r.end('missing')}
})
server.listen(0,'127.0.0.1',()=>{
 let url='http://127.0.0.1:'+server.address().port+'/'
 child=spawn(browser,['--user-data-dir='+tmp,'--headless=new','--window-size=1520,934','--no-first-run','--disable-background-networking','--user-data-dir='+tmp,'--no-default-browser-check','--disable-extensions','--mute-audio','--enable-unsafe-swiftshader',url],{stdio:['ignore','ignore','pipe']})
 child.stderr.on('data',d=>{if(/error.*(GLSL|WebGL|ANGLE)/i.test(String(d)))console.error(String(d).slice(0,380))})
 child.on('exit',()=>{if(!done)end(1)})
 timeout=setTimeout(()=>{console.error('render timeout');end(1)},100000)
})
