import {Theatre} from '../src/terrain.js'
import {heroes} from '../src/core.js'
function canvas(){const c=document.createElement('canvas'); c.style.position='absolute';c.style.inset=0;document.body.append(c);return c}
const game=new Theatre(canvas(),canvas())
game.resize(1520,934,1)
const start={x:286,y:440}
game.targetWidth=330
await game.setZone({id:1,mood:'sun',fire:[[226,484,31,.51],[216,412],[327,501]]},start)
const draw=async(frame,who,shot)=>{
  for(let i=0;i<3;i++)game.draw({units:frame,me:frame[0],points:[]},who,.04,true)
  const buffer=document.createElement('canvas');buffer.width=1520;buffer.height=934
  let k=buffer.getContext('2d')
  for(const c of document.querySelectorAll('canvas'))k.drawImage(c,0,0,1520,934)
  await fetch('/cap-'+shot,{method:'POST',body:await new Promise(r=>buffer.toBlob(r,'image/jpeg',.96))})
}
await draw([{x:286,y:440,model:1,a:2.29,id:1}],start,'start')
game.targetWidth=188
const group=heroes.map((h,i)=>({x:372+(i%4)*40+(i>3?19:0),y:308+Math.floor(i/4)*48,model:i+1,id:i+11,a:.21}))
await draw(group,{x:430,y:321},'cast')
let foes=['soldier','warden','crab','hound','stag','curator','wyrm'].map((m,i)=>({x:352+(i%4)*49+(i>3?24:0),y:300+Math.floor(i/4)*84,model:m,id:i+21,a:.48}))
game.targetWidth=279
await draw(foes,{x:430,y:332},'foes')
game.targetWidth=289
await draw(['whale','ray','wisp'].map((m,i)=>({x:358+i*84,y:300+Math.sin(i*2)*37,model:m,id:i+31,a:1.1})),{x:430,y:299},'creatures')
await fetch('/ok')
