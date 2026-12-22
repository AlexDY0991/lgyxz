/** Install the Debug build once, then run node qa/ios-update.mjs [simulator].
 * Loopback fixtures serve two successive website revisions. No live accounts. */
import {createServer} from 'node:http'
import {readFileSync,mkdirSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {strict as assert} from 'node:assert'
import {randomUUID} from 'node:crypto'
import {setTimeout as wait} from 'node:timers/promises'
const phone=process.argv[2]||'iPhone 17'
const sim=(...args)=>execFileSync('xcrun',['simctl',...args],{encoding:'utf8'}).trim()
const html=readFileSync('build/index.html','utf8'),script=readFileSync('build/game.js','utf8')
const build=html.match(/name="longge-build" content="([a-f0-9]+)"/)[1]
const key='boot-test-'+randomUUID()
const output='build/ios-update'
mkdirSync(output,{recursive:true})
let phase,seen,events
const mock=createServer((req,res)=>{
 const path=req.url.split('?')[0]
 seen.push(req.url)
 const reply=(status,mime,data)=>{res.writeHead(status,{'Content-Type':mime,'Cache-Control':'no-store'});res.end(data)}
 if(path==='/'){
  if(phase==='down')return reply(503,'text/html','maintenance')
  return reply(200,'text/html; charset=utf-8',html.replaceAll(build,phase))
 }
 if(/^\/part-[A-Z0-9]{8}\.js$/.test(path))return reply(200,'application/javascript',readFileSync('build'+path))
 if(path==='/game.js'){
  if(phase==='missing')return reply(404,'text/plain','missing')
  const patch=script.replaceAll(build,phase==='mixed'?'different':phase).replaceAll('LEGENDS OF LONGGE','试服 · '+phase)
  const report=`
   const reportReady=setInterval(()=>{
    if(!window.LONGGE_READY)return
    clearInterval(reportReady)
    const key=${JSON.stringify(key)},previous=localStorage.getItem(key)
    localStorage.setItem(key,window.CHIME_BUILD)
    fetch('/ok/'+window.CHIME_BUILD+'/'+previous)
   },80)`
  return reply(200,'application/javascript; charset=utf-8',patch+report)
 }
 if(path.startsWith('/ok/')){events.push(path);return reply(200,'text/plain','ok')}
 if(/^\/public\/(?:fonts\/)?\w+\.(?:webp|woff2)$/.test(path)){
  return reply(200,path.endsWith('woff2')?'font/woff2':'image/webp',readFileSync('.'+path))
 }
 reply(404,'text/plain','missing')
})
await new Promise((yes,no)=>mock.once('error',no).listen(43971,'127.0.0.1',yes))
try{
 const run=async(revision,previous)=>{
  phase=revision;seen=[];events=[]
  sim('launch','--terminate-running-process',phone,'com.pipimj.longge','-LocalWorld')
  if(previous!==undefined){
   for(let i=0;i<140&&!events.length;i++)await wait(100)
   assert.deepEqual(events,['/ok/'+phase+'/'+previous],JSON.stringify(seen))
   assert.ok(seen.includes('/game.js?v='+phase))
   assert.deepEqual(seen.filter(k=>k.includes('.webp')).map(k=>k.split('?')[0]),['/public/land15.webp'])
  }else{
   await wait(5500)
   assert.deepEqual(events,[])
  }
  await wait(750)
  sim('io',phone,'screenshot',output+'/'+phase+'.png')
  console.log(phase,seen)
 }
 await run('A',null)
 await run('B','A')
 await run('mixed')
 await run('missing')
 await run('down')
 console.log('Inspect screenshots in '+output+' for A, B and three offline screens.')
}finally{mock.close();mock.closeAllConnections()}
