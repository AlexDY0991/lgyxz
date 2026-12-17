import sharp from 'sharp'
import fs from 'node:fs'
let chk=process.argv.includes('verify'), data
if(chk)data=await import('../src/world.js')
for(let k of (process.argv.find(a=>a.startsWith("only="))?.slice(5).split(",").map(Number)||[1,2,3,4,5,6,7,8,9,10,11,12,13,14,16,17,18,19])){
let a=[]
if(chk){
const {zones,nav}=data,zone=zones[k],g=nav(k);let p=''
for(let y=0;y<600;y+=3)for(let x=0;x<900;x+=3)if(g.open(x,y))p+='M'+x+','+y+'h3v3h-3Z'
a.push('<path d="'+p+'" fill="#ccff94" opacity=".22"/>')
let all=[zone.spawn,...zone.points.map(t=>[t.x,t.y]),...zone.packs.map(t=>[t.x,t.y])]
let fail=0
for(let i in all){
let [x,y]=all[i],ok=g.open(x,y),route=g.path({x:zone.spawn[0],y:zone.spawn[1]},{x,y})
let isNear=route?.length?Math.hypot(route.at(-1).x-x,route.at(-1).y-y)<5:false
if(!ok||!isNear){console.log(k,i,x,y,ok,route?.at(-1));fail++}
a.push('<circle fill="'+(!ok||!isNear?'red':i==0?'#fff':i<=zone.points.length?'#ffca4f':'#89d9fb')+'" stroke="black" cx="'+x+'" cy="'+y+'" r="6"/>')
}
if(!fail)console.log(k,'ok',all.length)
}
for(let x=50;x<900;x+=50)a.push('<path d="M'+x+',0v600" stroke="'+(x%100===0?'white':'#222')+'" opacity=".35"/>')
for(let y=50;y<600;y+=50)a.push('<path d="M0,'+y+'h900" stroke="'+(y%100===0?'white':'#222')+'" opacity=".35"/>')
for(let x=0;x<900;x+=100)for(let y=0;y<600;y+=100)a.push('<text style="font:10px Helvetica; paint-order:stroke;" stroke="#101215" stroke-width="2" fill="#fff" x="'+(x+3)+'" y="'+(y+11)+'">'+x+','+y+'</text>')
const buf=Buffer.from('<svg width="900" height="600" xmlns="http://www.w3.org/2000/svg">'+a.join('')+'</svg>')
await sharp('public/map'+('0'+k).slice(-2)+'.webp').resize(900,600).composite([{input:buf}]).jpeg({quality:87}).toFile('qa/'+(chk?'test':'grid')+k+'.jpg')
}
