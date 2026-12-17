import {Atlas} from '../src/ui/atlas.js'
import {Media} from '../src/ui/base.js'
const media=new Media()
const canvas=document.createElement('canvas')
const n=new Atlas({settings:{control:'wasd',motion:true},saved:()=>null},canvas,media)
await media.start()
n.resize(1600,984,1);n.time=6;n.active=true;n.home()
async function picture(label){await fetch('/cap-'+label,{method:'POST',body:await new Promise(r=>canvas.toBlob(r,'image/jpeg',.97))})}
await picture('home')
n.choose(false)
for(let i of [1,2,5]){
 n.select=i
 n.selectScreen()
 await Promise.all(Object.values(media.loading))
 n.selectScreen()
 await picture('pick'+i)
}
n.resize(1280,720,1);n.select=6;n.selectScreen()
await Promise.all(Object.values(media.loading))
n.selectScreen();await picture('pick6')
await fetch('/ok')
