/**
 * Prepare one immutable set of review files. Publication is performed by the
 * authenticated Sites owner. Nothing here contains a Site token or reads saves.
 */
import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {sourceZip,verifyZip} from './source-zip.mjs'
import {strict as assert} from 'node:assert'
import sharp from 'sharp'
import {buildStamp,digest,fingerprint} from './revision.mjs'
const self=fileURLToPath(import.meta.url)
const record=/<script type="application\/json" id="records">([\s\S]+?)<\/script>/
const read=p=>fs.readFileSync(p,'utf8')
const meta=p=>JSON.parse(read(p))
const json=data=>JSON.stringify(data,null,2)+'\n'
const hash=p=>digest(fs.readFileSync(p))
function source(root){
 const file=name=>path.join(root,name)
 const html=read(file('审查入口.html')),data=JSON.parse(html.match(record)[1])
 const log=meta(file('docs/版本记录.json'))
 assert.equal(data.version,meta(file('package.json')).version,'Rebuild the review index.')
 assert.equal(log[0].version,data.version,'Add the new release to docs/版本记录.json first.')
 assert.deepEqual(meta(file('build/revision.json')),buildStamp(root),'Runtime changed. Run npm run build before publishing.')
 assert.equal(data.revision,fingerprint(data.files))
 for(const f of data.files){
  assert.ok(!path.isAbsolute(f.name)&&!f.name.split('/').includes('..')&&!/[\\<>?#"\x00-\x1f]/.test(f.name),'Invalid path')
  assert.equal(hash(file(f.name)),f.sha,'Index out of date for '+f.name)
  if(f.src!==undefined)assert.equal(digest(f.src),f.sha,'Source text differs from '+f.name)
 }
 for(const f of read(file('SHA256SUMS.txt')).trim().split('\n')){
  const key=f.slice(66)
  assert.ok(key==='审查入口.html'||data.files.some(t=>t.name===key))
  assert.equal(hash(file(key)),f.slice(0,64),'Local checksum mismatch for '+key)
 }
 return {file,html,data,log}
}
function inventory(dir){
 const list=[]
 function scan(sub){
  for(const n of fs.readdirSync(path.join(dir,sub)).sort()){
   if(n==='.DS_Store')continue
   const key=sub+ n,p=path.join(dir,key)
   if(fs.lstatSync(p).isSymbolicLink())throw Error('Unexpected symlink '+key)
   if(fs.statSync(p).isDirectory()){scan(key+'/');continue}
   if(key==='release.json')continue
   list.push({name:key,sha:hash(p),bytes:fs.statSync(p).size})
  }
 }
 scan('');return list
}
export function verify(root,site){
 const {data}=source(root),key=n=>path.join(site,n)
 const info=meta(key('release.json')),view=JSON.parse(read(key('index.html')).match(record)[1])
 assert.equal(info.revision,data.revision,'A new snapshot is pending')
 assert.equal(info.version,data.version)
 assert.equal(view.revision,info.revision)
 assert.equal(view.version,info.version)
 assert.equal(fingerprint(view.files),info.revision)
 assert.equal(hash(key('game.js')),hash(path.join(root,'build/game.js')))
 assert.equal(hash(key('SHA256SUMS.txt')),hash(path.join(root,'SHA256SUMS.txt')))
 assert.ok(read(key('play/index.html')).includes('game.js?v='+info.revision))
 verifyZip(fs.readFileSync(key('source.zip')),view.files.filter(f=>f.src!==undefined))
 const list=inventory(site)
 assert.deepEqual(info.files,list,'Staging files have changed')
 assert.equal(fingerprint(list),info.payload)
 assert.equal(info.game,hash(key('game.js')))
 for(const item of view.files){
  if(item.src!==undefined)assert.equal(digest(item.src),item.sha)
  if(item.webpath)assert.ok(fs.existsSync(key(item.webpath)),item.webpath)
 }
 assert.ok(!list.some(f=>/(?:^|\/)(?:state|node_modules|\.git|\.env|private|ref_input|secrets?)(?:\/|\.|$)|\.(?:db|sqlite|pem|key|heic)$/i.test(f.name)))
 return info
}
export async function stageReview(root,site){
 const {file,html,data,log}=source(root)
 const parent=path.dirname(site)
 fs.mkdirSync(parent,{recursive:true})
 const prev=path.join(site,'release.json')
 if(fs.existsSync(site)&&fs.readdirSync(site).length&&!fs.existsSync(prev)){
  // A pre-manifest directory is accepted only when it is the known review site.
  const old=path.join(site,'index.html')
  if(!fs.existsSync(old)||!read(old).includes('龙哥英雄传 · 工程审查室')||!fs.existsSync(path.join(site,'play/index.html')))throw Error('Output directory contains unrelated files')
 }
 const stage=fs.mkdtempSync(path.join(parent,'.review-')),next=key=>path.join(stage,key)
 const put=(name,bytes)=>{fs.mkdirSync(path.dirname(next(name)),{recursive:true});fs.writeFileSync(next(name),bytes)}
 const paths=[],links={},rev=data.revision
 const format='review-art-2'
 const oldInfo=fs.existsSync(prev)?meta(prev):null
 const oldItems=oldInfo?.format===format?new Map(oldInfo.files.map(item=>[item.name,item])):new Map()
 const oldFiles=oldInfo&&fs.existsSync(path.join(site,'index.html'))?new Map(JSON.parse(read(path.join(site,'index.html')).match(record)[1]).files.map(f=>[f.name,f])):new Map()
 async function resize(f,target,width,height,quality){
  const prior=path.join(site,target)
  if(oldItems.has(target)&&oldFiles.get(f.name)?.sha===f.sha&&fs.existsSync(prior)&&hash(prior)===oldItems.get(target).sha){
   put(target,fs.readFileSync(prior));return
  }
  const image=sharp(file(f.name)).resize({width,height,fit:'inside',withoutEnlargement:true})
  put(target,await image.webp({quality,effort:4}).toBuffer())
 }
 try{
  data.web=true
  for(const f of data.files){
   const name=f.name
   if(f.src!==undefined)paths.push(f)
   if(name.startsWith('art/')&&f.image){
    f.webpath='art/'+path.parse(name).name+'.webp'
    await resize(f,f.webpath,1350,1390,86)
   }else if(name.startsWith('public/')){
    f.webpath=name
    if(/^public\/land\d+/.test(name))await resize(f,name,2200,undefined,88)
    else put(name,fs.readFileSync(file(name)))
    links[path.parse(name).name]=name+'?v='+rev
   }else if(name.startsWith('docs/')&&!f.src){
    f.webpath=name==='docs/龙哥英雄传-首版游戏设计书.pdf'?'design.pdf':name
    put(f.webpath,fs.readFileSync(file(name)))
   }else if(name==='build/game.js')f.webpath='game.js'
   else if(name.startsWith('build/')&&name.endsWith('.html'))f.webpath='play/'
  }
  put('SHA256SUMS.txt',fs.readFileSync(file('SHA256SUMS.txt')))
  put('source.zip',sourceZip(paths))
  const tag=JSON.stringify(data).replaceAll('<','\\u003c')
  put('index.html',html.replaceAll("url('public/land15.webp')","url('public/land15.webp?v="+rev+"')").replace(record,()=>'<script type="application/json" id="records">'+tag+'</script>'))
  put('robots.txt','User-agent: *\nDisallow: /\n')
  put('game.js',fs.readFileSync(file('build/game.js')))
  const script='<script>window.CATALOG_PREVIEW=true;window.CHIME_FILES='+JSON.stringify(links).replaceAll('<','\\u003c')+';window.REVIEW_REVISION="'+rev+'";</script>'
  put('play/index.html',read(file('build/index.html')).replace('<head>','<head><base href="/">'+script).replace(/src="\/game\.js(\?v=[^"]*)?"/,'src="/game.js?v='+rev+'"'))
  const files=inventory(stage)
  const info={version:data.version,revision:rev,format,title:log[0].title,game:hash(next('game.js')),payload:fingerprint(files),files}
  put('release.json',json(info))
  verify(root,stage)
  const backup=stage+'-previous'
  if(fs.existsSync(site))fs.renameSync(site,backup)
  try{fs.renameSync(stage,site)}catch(err){
   if(fs.existsSync(backup))fs.renameSync(backup,site)
   throw err
  }
  if(fs.existsSync(backup))fs.rmSync(backup,{recursive:true,force:true})
  return info
 }finally{fs.rmSync(stage,{recursive:true,force:true})}
}
if(process.argv[1]===self){
 const root=path.resolve(path.dirname(self),'..'),site=path.join(root,'review-site')
 const result=process.argv.includes('--check')?verify(root,site):await stageReview(root,site)
 console.log('Review',result.version,result.revision.slice(0,12),result.files.length,'files verified in',site)
}
