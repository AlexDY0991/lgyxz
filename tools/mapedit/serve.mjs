// Map editor: node tools/mapedit/serve.mjs [port], then open http://localhost:5178
// Serves the editor, the painted plates in public/, and reads and writes the
// large maps in src/maps/*.json. Listens on this computer only.
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import {build} from 'esbuild'
import {fileURLToPath} from 'node:url'
const root=path.resolve(fileURLToPath(new URL('../..',import.meta.url)))
const maps=path.resolve(process.env.MAPS_DIR||path.join(root,'src/maps'))
const port=+(process.argv[2]||process.env.PORT||5178)
const page=fs.readFileSync(new URL('./index.html',import.meta.url),'utf8')
const types={'.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.json':'application/json'}
const send=(res,code,body,type='text/plain; charset=utf-8')=>{res.writeHead(code,{'content-type':type,'cache-control':'no-store'});res.end(body)}
const server=http.createServer(async(req,res)=>{
 const url=new URL(req.url,'http://x'),p=decodeURIComponent(url.pathname)
 try{
  if(p==='/')return send(res,200,page,'text/html; charset=utf-8')
  if(p==='/editor.js'){
   // Built on every load, so the editor always matches world.js and nav.js.
   const out=await build({entryPoints:[path.join(root,'tools/mapedit/editor.js')],bundle:true,format:'esm',write:false,charset:'utf8',logLevel:'silent'})
   return send(res,200,out.outputFiles[0].text,'text/javascript; charset=utf-8')
  }
  if(p.startsWith('/public/')){
   const f=path.join(root,'public',path.normalize(p.slice(8)).replace(/^(\.\.[/\\])+/,''))
   if(!f.startsWith(path.join(root,'public'))||!fs.existsSync(f))return send(res,404,'not found')
   return send(res,200,fs.readFileSync(f),types[path.extname(f)]||'application/octet-stream')
  }
  if(p==='/maps')return send(res,200,JSON.stringify(fs.existsSync(maps)?fs.readdirSync(maps).filter(f=>f.endsWith('.json')).sort():[]),types['.json'])
  const m=p.match(/^\/maps\/([a-z0-9_-]+\.json)$/i)
  if(m){
   const f=path.join(maps,m[1])
   if(req.method==='GET')return fs.existsSync(f)?send(res,200,fs.readFileSync(f),types['.json']):send(res,404,'not found')
   if(req.method==='PUT'){
    let body='';for await(const c of req)body+=c
    const data=JSON.parse(body)
    if(!Number.isFinite(data.id)||!Array.isArray(data.spawn))return send(res,400,'地图缺少 id 或 spawn')
    fs.mkdirSync(maps,{recursive:true})
    fs.writeFileSync(f+'.new',JSON.stringify(data,null,1)+'\n');fs.renameSync(f+'.new',f)
    return send(res,200,'ok')
   }
  }
  send(res,404,'not found')
 }catch(e){send(res,500,String(e.message||e))}
})
server.listen(port,'127.0.0.1',()=>console.log('地图编辑器：http://localhost:'+server.address().port+'   （地图文件在 '+path.relative(root,maps)+'/）'))
