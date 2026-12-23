/** Packs the flying game for the host: one script, one stylesheet, one page,
 * each named by its content so phones keep them for good. The game itself is
 * in game/ (see README.md); pad.js and pad.css are what 龙哥传说 adds. */
import fs from 'node:fs'
import path from 'node:path'
import {createHash} from 'node:crypto'
import {transform} from 'esbuild'

const read=f=>fs.readFileSync('sky/'+f,'utf8')
const name=(ext,data)=>'sky-'+createHash('sha256').update(data).digest('hex').slice(0,8).toUpperCase()+'.'+ext
/** Writes the three files through `publish(name, text)`; returns the page's address. */
export async function packSky(publish,url){
 const page=read('game/page.html'),small={minify:true,charset:'utf8',target:['chrome110','safari17','firefox115']}
 const sources=[...page.matchAll(/<script src="(js\/[^"]+)"><\/script>/g)].map(m=>'game/'+m[1])
 const js=[]
 for(const f of [...sources,'pad.js'])js.push(path.basename(f)==='three.min.js'?read(f):(await transform(read(f),small)).code)
 const css=(await transform((read('game/css/style.css')+read('pad.css'))
  .replace(/url\(\.\.\/(?:img|font)\/([^)]+)\)/g,(_,f)=>'url('+url('sky/'+f)+')')
  // The frame around the game knows the notch; the page inside may not.
  .replace(/env\(safe-area-inset-(left|right|top|bottom)\)/g,(all,side)=>'var(--safe-'+side+','+all+')'),{...small,loader:'css'})).code
 const script=js.join('\n;'),a=name('js',script),b=name('css',css)
 const html=page.replace(/<!--[\s\S]*?-->\n?/g,'').replace(/<script src="js\/[^"]+"><\/script>\n?/g,'')
  .replace(/<link rel="stylesheet"[^>]*>/,'<link rel="stylesheet" href="/'+b+'">').replace('</body>',read('pad.html')+'<script src="/'+a+'"></script>\n</body>')
 const c=name('html',html)
 publish(a,script);publish(b,css);publish(c,html)
 return '/'+c
}
