/** Validate all skill-to-picture bindings. Optional labeled review sheets. */
import assert from 'node:assert/strict'
import fs from 'node:fs'
import sharp from 'sharp'
import {heroes} from '../src/core.js'
const order=[1,11,12,9,8,13,7,10],used=new Set(),out=process.argv[2]
if(out)fs.mkdirSync(out,{recursive:true})
for(const [j,id] of order.entries()){
 const h=heroes[id-1],s=h.second
 for(const [i,a] of [...s.skills,s.mastery,s.passiveSkill].entries()){
  assert.equal(a.id,'K'+('0'+id).slice(-2)+'QWERXP'[i])
  assert.equal(a.icon,i===5?'pa'+(14+j):'sk'+(68+j*5+i))
  const b=await sharp('public/'+a.icon+'.webp').metadata()
  assert.deepEqual([b.width,b.height],[170,170])
  assert.ok(!used.has(a.icon));used.add(a.icon)
 }
}
if(out)for(let side=0;side<2;side++){
 const ops=[],font='Noto Serif CJK SC'
 const label=(s,x,y,width,size,color='#f3daaa')=>ops.push({left:x,top:y,input:Buffer.from(`<svg width="${width}" height="60"><text x="${width/2}" y="${size+2}" text-anchor="middle" font-size="${size}" font-family="${font}" fill="${color}">${s}</text></svg>`)})
 const labels=['守阵','破阵','花城','带刺','快刀','重刀','穿云','散雨','风雪','流火','蛾群','引灯','合奏','独奏','愈歌','浪歌']
 for(let i=0;i<4;i++){
  const k=i+side*4,h=heroes[order[k]-1],y=i*460+15
  label(h.name,0,y,1120,34)
  for(const [j,b] of [h,h.second].entries()){
   const top=y+65+j*194
   label(labels[k*2+j],0,top+48,108,27)
   for(const [m,a] of [b.passiveSkill,...b.skills,b.mastery].entries()){
    const x=110+m*166
    ops.push({left:x+11,top,input:await sharp('public/'+a.icon+'.webp').resize(144).png().toBuffer()})
    label(a.name,x,top+149,166,22,'#ece6db')
   }
  }
 }
 await sharp({create:{width:1120,height:1860,channels:3,background:'#101319'}}).composite(ops).jpeg({quality:94}).toFile(out+'/skills'+(side+1)+'.jpg')
}
console.log('PASS 48 unique second-kit images, correct dimensions and slot order')
