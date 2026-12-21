// Cut one painted large map into the game's tiles:
//   node tools/mapedit/cut.mjs <image> <art id> <columns> <rows>
// writes public/landNN_c_r.webp (2200 × 1467 each, one per 900 × 600 of map)
// and public/mapNN.webp (the whole map, shown while tiles load and on the
// travel map). The image is scaled to columns × rows tiles first.
import sharp from 'sharp'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
const [file,art,cols,rows]=process.argv.slice(2)
if(!file||!(+art>0)||!(+cols>0)||!(+rows>0)){console.error('用法：node tools/mapedit/cut.mjs 图片 地图编号 横向块数 纵向块数');process.exit(1)}
const root=path.resolve(fileURLToPath(new URL('../..',import.meta.url))),NN=String(+art).padStart(2,'0')
const TW=2200,TH=1467,W=TW*cols,H=TH*rows
const whole=await sharp(file,{limitInputPixels:false}).resize(W,H,{fit:'fill',kernel:'lanczos3'}).toBuffer({resolveWithObject:false})
for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){
 const out=path.join(root,'public','land'+NN+'_'+c+'_'+r+'.webp')
 await sharp(whole,{limitInputPixels:false}).extract({left:c*TW,top:r*TH,width:TW,height:TH}).webp({quality:84}).toFile(out)
}
// Overview: at most 2200 wide, so it costs no more than one tile.
const ow=Math.min(2200,W)
await sharp(whole,{limitInputPixels:false}).resize(ow,Math.round(ow*H/W)).webp({quality:80}).toFile(path.join(root,'public','map'+NN+'.webp'))
console.log('已切出 '+cols*rows+' 块 land'+NN+'_c_r.webp 和缩略图 map'+NN+'.webp')
