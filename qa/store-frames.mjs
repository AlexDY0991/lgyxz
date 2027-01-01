/** Puts one line of words over each App Store picture (2868×1320, no alpha).
 *   node qa/store-frames.mjs folder-with-en-and-zh out-folder */
import fs from 'node:fs'
import path from 'node:path'
import {pathToFileURL} from 'node:url'
import {launch} from './browser.mjs'
const [from,out='build/store']=process.argv.slice(2),url=f=>pathToFileURL(path.resolve(f)).href
const WORDS={
 en:['Bring down giants together','Eight heroes, eight ways to fight','Cut through the tide','Meet friends in a painted world','Read the ground, then hit back','Seven caves wait below','Every map hides something','One move, two ways to play'],
 zh:['并肩击倒巨龙','八位英雄，八种打法','杀穿兽潮','在手绘的世界里结伴同行','看清地面，再还手','脚下还有七座洞穴','每张地图都藏着东西','同一招，两种打法']
}
const b=await launch(),page=await (await b.newContext({viewport:{width:956,height:440},deviceScaleFactor:3})).newPage(),tmp=path.resolve(from,'frame.html')
for(const l of ['en','zh']){
 fs.mkdirSync(path.join(out,l),{recursive:true})
 for(let i=0;i<WORDS[l].length;i++){
  fs.writeFileSync(tmp,`<!doctype html><meta charset=utf-8><style>
@font-face{font-family:C;src:url(${url('public/fonts/cinzel.woff2')})}
@font-face{font-family:Z;src:url(${url('public/fonts/serif.woff2')})}
*{box-sizing:border-box;margin:0}body{width:956px;height:440px;overflow:hidden;background:#0a0c12;position:relative}
.b{position:absolute;inset:-30px;background:url(${url('public/land15.webp')}) 50% 30%/cover;filter:blur(7px) brightness(.5)}
h1{position:absolute;left:0;right:0;top:0;height:74px;display:grid;place-items:center;color:#f4dfae;font:600 ${l==='en'?33:35}px C,Z,"Noto Serif CJK SC","Noto Serif SC",serif;letter-spacing:${l==='en'?.5:3}px;text-shadow:0 2px 10px #000}
img{position:absolute;left:50%;top:76px;width:760px;transform:translateX(-50%);border-radius:18px;outline:1.5px solid #c9a45c;box-shadow:0 12px 40px #000c}
</style><div class=b></div><h1>${WORDS[l][i]}</h1><img src="${l}/${i+1}.png">`)
  await page.goto(url(tmp));await page.evaluate(()=>document.fonts.ready);await page.waitForTimeout(150)
  await page.screenshot({path:path.join(out,l,(i+1)+'.jpg'),type:'jpeg',quality:93})
 }
}
fs.rmSync(tmp);await b.close();console.log('ok')
