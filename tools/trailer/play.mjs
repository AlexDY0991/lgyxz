/** Films real play:  node play.mjs clip [every]   ->  cache/play/<clip>/0000.jpg ... */
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import {createRequire} from 'node:module';import {build} from 'esbuild'
const {chromium}=createRequire('/opt/node22/lib/node_modules/')('playwright')
const root=path.resolve(import.meta.dirname,'../..'),cache=process.env.TRAILER_CACHE||root+'/build/trailer',[,,list,every=1]=process.argv
const code=(await build({entryPoints:[import.meta.dirname+'/stage.js'],bundle:true,format:'esm',write:false,charset:'utf8'})).outputFiles[0].text,files={}
for(const [d,p,x] of [['models','model:','.glb'],['','','.webp'],['sprites','sprites/','.webp']])for(const f of fs.readdirSync(root+'/public/'+d))if(f.endsWith(x))files[p+f.slice(0,-x.length)]='/public/'+(d?d+'/':'')+f
const type={'.webp':'image/webp','.glb':'model/gltf-binary','.woff2':'font/woff2'}
const server=http.createServer((q,r)=>{const u=decodeURIComponent(q.url.split('?')[0]);if(u==='/'){r.setHeader('content-type','text/html');return r.end('<meta charset=utf-8><style>@font-face{font-family:LonggeSerif;src:url(/public/fonts/serif.woff2)}canvas{position:absolute;left:0;top:0}</style><body><script>globalThis.CHIME_FILES='+JSON.stringify(files)+'</script><script type=module src=/s.js></script>')}
 if(u==='/s.js'){r.setHeader('content-type','text/javascript');return r.end(code)}const f=path.join(root,u);if(u.startsWith('/public/')&&fs.existsSync(f)){r.setHeader('content-type',type[path.extname(f)]||'application/octet-stream');return fs.createReadStream(f).pipe(r)}r.writeHead(404);r.end()}).listen(0,'127.0.0.1');await new Promise(y=>server.on('listening',y))
const br=await chromium.launch({executablePath:'/opt/pw-browsers/chromium',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--ignore-gpu-blocklist']})
try{for(const name of list.split(',')){
 const p=await br.newPage({viewport:{width:1920,height:816}});p.on('console',m=>console.error(name,m.text().slice(0,200)));p.on('pageerror',e=>console.error(name,e.message.slice(0,300)));await p.goto('http://127.0.0.1:'+server.address().port);await p.waitForFunction(()=>window.ready)
 const n=await p.evaluate(n=>begin(n),name),d=cache+'/play/'+name;fs.rmSync(d,{recursive:true,force:true});fs.mkdirSync(d,{recursive:true})
 for(let i=0;i<n;i++){const s=await p.evaluate(()=>next());if(i%every===0)fs.writeFileSync(d+'/'+String(i).padStart(4,'0')+'.jpg',Buffer.from(s.slice(23),'base64'))}
 console.log(name,n);await p.close()
}}finally{await br.close();server.close()}
