// A cave as a plain block model, seen by the game's own camera, to paint over:
//   node tools/mapedit/caves/clay.mjs p80 out.png 2496
// A hero is about 38 of these units tall. shape.mjs works out the footing from
// the same plan, so nothing has to be traced on the painting.
import http from 'node:http';import fs from 'node:fs'
import {launch} from '../../../qa/browser.mjs'
import {fileURLToPath} from 'node:url'
const here=fileURLToPath(new URL('./',import.meta.url))
const [p,out,w='1500',q='']=process.argv.slice(2)
const s=http.createServer((r,a)=>{const q=r.url.split('?')[0].slice(1),f=q.startsWith('three.')?here+'../../../node_modules/three/build/'+q:here+q;try{const b=fs.readFileSync(f);a.setHeader('content-type',f.endsWith('js')?'text/javascript':'text/html');a.end(b)}catch{a.statusCode=404;a.end()}}).listen(0)
await new Promise(r=>s.once('listening',r))
const b=await launch(),g=await b.newPage({viewport:{width:+w,height:Math.round(w/1.5)}})
g.on('pageerror',e=>console.log(e.stack));g.on('console',m=>m.type()==='error'&&console.log(m.text()))
await g.goto(`http://127.0.0.1:${s.address().port}/clay.html?p=${p}&w=${w}&${q}`);await g.waitForFunction(()=>window.ready,null,{timeout:80000})
await g.screenshot({path:out});if(!q)fs.writeFileSync(out+'.lamps.json',JSON.stringify(await g.evaluate(()=>window.lamps)));await b.close();s.close()
