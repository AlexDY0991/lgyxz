/** Exercise version notices and deep links on a temporary loopback host. */
import fs from 'node:fs'
import {strict as assert} from 'node:assert'
import path from 'node:path'
import http from 'node:http'
import {launch} from './browser.mjs'
import {digest} from '../tools/revision.mjs'
const dir=path.resolve(process.argv[2]||'review-site')
const load=file=>fs.readFileSync(path.join(dir,file))
const stamp=JSON.parse(load('release.json'))
for(let f of stamp.files)assert.equal(digest(load(f.name)),f.sha,f.name)
let newer=false,offline=false,checks=0
const hash='3f'.repeat(32)
const server=http.createServer((req,res)=>{
 const url=new URL(req.url,'http://127.0.0.1')
 let key=decodeURIComponent(url.pathname).slice(1)
 if(!key||key.endsWith('/'))key+='index.html'
 if(key==='release.json'){
  checks++
  res.writeHead(offline?503:200,{'Content-Type':'application/json'})
  res.end(JSON.stringify(newer?{...stamp,version:'0.4.1-test',revision:hash}:stamp));return
 }
 const entry=stamp.files.find(f=>f.name===key)
 if(!entry){res.writeHead(404);res.end();return}
 const type={'.webp':'image/webp','.html':'text/html; charset=utf-8','.jpg':'image/jpeg','.js':'text/javascript','.zip':'application/zip'}
 res.writeHead(200,{'Content-Type':type[path.extname(key)]||'application/octet-stream'})
 res.end(load(key))
})
const browser=await launch()
try{
 await new Promise(done=>server.listen(0,'127.0.0.1',done))
 const base='http://127.0.0.1:'+server.address().port+'/'
 const page=await browser.newPage({viewport:{width:1380,height:908}})
 const errors=[]
 page.on('pageerror',error=>errors.push(error.message))
 await page.goto(base+'#hero/1')
 const check=page.locator('#check-release')
 const visible=text=>page.getByText(text,{exact:true}).first().waitFor({timeout:3500})
 await check.click()
 await visible('已是最新版本')
 const links=await page.getByText('实机演示 ↗',{exact:true}).evaluateAll(a=>a.map(x=>x.href))
 assert.equal(links.length,5)
 assert.ok(links.at(-1).endsWith('?v='+stamp.revision+'#demo=H02R'))
 await page.locator('#release a').click()
 await visible('版本记录')
 await page.goto(base+'#code/src/combat.js')
 await page.locator('#query').fill('H01Q')
 const prior=checks
 newer=true
 await check.click();await visible('载入新版本')
 assert.ok(checks>prior)
 assert.equal(await page.locator('#query').inputValue(),'H01Q')
 await page.locator('#later').click()
 assert.ok(await page.locator('#refresh').isHidden())
 await check.click();await visible('载入新版本')
 await page.locator('#switch-build').click()
 await page.waitForURL(base+'?v='+hash+'#code/src/combat.js')
 await page.locator('#code').waitFor()
 assert.ok(page.url().endsWith('#code/src/combat.js'))
 newer=false;offline=true
 await check.click()
 await visible('暂时无法核对版本')
 assert.ok(await page.locator('#code').isVisible())
 offline=false
 await check.click();await visible('已是最新版本')
 assert.deepEqual(errors,[])
 console.log('PASS synced files, hash, hot update notice, postpone, route, offline fallback, recovery')
}finally{
 await browser.close()
 server.closeAllConnections()
 server.close()
}
