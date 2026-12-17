// Soft volumetric sprites with a seeded, five-octave turbulence field.
// Alpha is baked once. No readback from the game canvas or GPU.
import {makeCanvas} from './ink.js'
import {seedRng,lerp,clamp} from './core.js'
const atlas=new Map(),rand=seedRng(7001)
const field=Float32Array.from({length:65536},()=>rand())
const sample=(x,y)=>field[(x&255)|((y&255)<<8)]
function value(x,y){
 const i=Math.floor(x),j=Math.floor(y)
 let u=x-i,v=y-j
 u=u*u*(3-2*u);v=v*v*(3-2*v)
 return lerp(lerp(sample(i,j),sample(i+1,j),u),lerp(sample(i,j+1),sample(i+1,j+1),u),v)
}
const grains=[]
function cloud(seed){
 if(grains[seed])return grains[seed]
 const img=makeCanvas(144),g=img.getContext('2d'),raw=g.createImageData(144,144)
 for(let y=0;y<144;y++)for(let x=0;x<144;x++){
  let r=Math.hypot(x-72,y-72)/72
  if(r>1)continue
  const dx=value(x/23,y/33)*13,dy=value(x/26+111,y/25)*12
  let xx=(x+dx)/32+seed*4,yy=(y+dy)/24+seed*31,n=0,a=.54
  for(let i=0;i<5;i++){
   n+=value(xx,yy)*a
   const h=xx
   xx=(xx*1.82-yy*.92);yy=yy*1.82+h*.92;a*=.55
  }
  const i=(x+y*144)*4
  raw.data[i]=raw.data[i+1]=raw.data[i+2]=255
  raw.data[i+3]=Math.round(255*clamp((n-.34)*2.41,0,1)*clamp(1.35-r*1.52,0,1))
 }
 g.putImageData(raw,0,0)
 grains[seed]=img;return img
}
function stamp(seed,tint){
 const key=seed+tint
 if(atlas.has(key))return atlas.get(key)
 const img=makeCanvas(144),g=img.getContext('2d')
 g.drawImage(cloud(seed),0,0)
 g.globalCompositeOperation='source-in'
 g.fillStyle=tint;g.fillRect(0,0,144,144)
 atlas.set(key,img)
 return img
}
export function plume(g,x,y,w,h,turn,seed,tint,strength){
 if(strength<.02||w<1||h<1)return
 g.save();g.translate(x,y);g.rotate(turn);g.globalAlpha*=Math.min(1,strength)
 g.drawImage(stamp(seed%4,tint),-w,-h,w*2,h*2)
 g.restore()
}
