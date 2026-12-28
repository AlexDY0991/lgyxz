import {arc,dot,line,lozenge,star,glowAt,makeCanvas,tau} from '../ink.js'

// Two metals, an enamel and a silhouette per family. Keep the weapon's actual
// shape (bow, shield, etc.) visible under a small version of the same seal.
const themes=[
 ['#19516c','#61f4f6','#ffc775',0],['#372166','#ce97ff','#ded8ff',1],
 ['#931f18','#ff6937','#ffcc74',2],['#424132','#f6ae43','#eabe84',3],
 ['#23467d','#79dfff','#dcf6ff',4],['#115347','#73ffc0','#ffdb90',5],
 ['#662337','#ff9653','#ffe3ad',1],['#2b2655','#90a2ff','#ffc786',4],
 ['#266073','#c4ffff','#f2fafb',5],['#6a3027','#ffb738','#efb289',2],
 ['#714025','#ffdd84','#fff1c1',0],['#653755','#ffa7ab','#ffce8a',3]
]
const mantles=[
 'M4 48 Q31 43 39 14 Q41 32 31 39 L47 30 Q36 54 6 59Z',
 'M4 48 L23 30 17 35 26 6 32 28 46 17 38 42 6 57Z',
 'M3 48 Q35 38 30 7 Q45 23 34 35 L46 22 Q43 48 7 55Z',
 'M3 48 L23 21 40 27 48 43 34 40 26 50 6 58Z',
 'M5 49 L26 15 26 34 45 9 37 39 46 34 31 48 6 58Z',
 'M4 48 Q23 47 44 12 Q46 31 31 39 Q42 36 46 31 Q42 51 6 57Z'
]
const seals=[
 'M0 -12 L2 -9 Q9 -8 8 2 L11 6 H-11 L-8 2 Q-9 -8 -2 -9 Z M-3 8 H3 L0 11 Z',
 'M0 -14 L3 -4 12 0 3 4 0 14 -3 4 -12 0 -3 -4Z',
 'M-3 -13 Q5 -9 5 -2 L9 -7 Q14 6 2 11 L0 2 -4 10 Q-13 6 -8 -5 L-6 1 Q0 -5 -3 -13Z',
 'M0 -11 L12 7 0 11 -12 7 Z M0 -4 L-5 4 0 6 5 4 Z',
 'M5 -11 A12 12 0 1 0 11 5 A11 11 0 0 1 5 -11Z',
 'M0 -13 Q-7 -4 0 6 Q7 -4 0 -13 M-12 -5 Q-4 -4 -1 10 Q-11 8 -12 -5 M12 -5 Q4 -4 1 10 Q11 8 12 -5'
]
const cache=new Map()
function overlay(k,chest){
 const id=k*2+Number(chest)
 if(cache.has(id))return cache.get(id)
 const canvas=makeCanvas(200),g=canvas.getContext('2d')
 const [deep,glint,gold,shape]=themes[k]
 g.scale(2,2)
 const gradient=(a,b,c,d,...colors)=>{
  const m=g.createLinearGradient(a,b,c,d)
  colors.forEach((v,i)=>m.addColorStop(i/(colors.length-1),v))
  return m
 }
 const plate=(d,fill,stroke,w)=>{
  const p=new Path2D(d)
  g.fillStyle=fill;g.fill(p,'evenodd')
  if(stroke){g.strokeStyle=stroke;g.lineWidth=w;g.stroke(p)}
 }
 g.fillStyle=gradient(0,0,40,94,deep+'a8',deep+'12',deep+'30','#070916cb')
 g.fillRect(0,0,100,100)
 glowAt(g,glint,50,38,70,.24)
 for(const side of [-1,1]){
  g.save();g.translate(50,0);g.scale(side,1)
  if(chest){
   g.translate(0,7);g.scale(1,.92)
   const edge=gradient(9,40,37,18,'#59341d',gold,'#fffde8','#88603e',gold)
   const silk=gradient(10,34,36,52,deep,'#090b19',deep,glint,deep,'#10101f')
   plate('M0 49 L26 33 19 71 23 93 5 81 0 92Z',silk,edge,1)
   plate('M0 37 L14 18 13 10 22 18 21 35 0 55Z',silk,edge,2)
   for(let j=0;j<3;j++){
    g.save();g.translate(0,j*9+2)
    plate('M0 60 L22 48 18 56 0 69Z',gradient(0,51,0,68,deep,'#0a0d1f',deep),edge,1.3)
    g.restore()
   }
   plate(mantles[shape],silk,edge,1.5)
   plate('M0 46 Q24 41 34 29 Q26 44 0 56Z',edge)
   line(g,[9,53,29,45,37,39],glint,1)
   star(g,29,34,6,'#fffcea')
  }
  for(let j=0;j<10;j++)dot(g,34+(j*37+k)%15,(j*23+k*9)%96,j%3?.5:1,glint)
  g.restore()
 }
 g.translate(chest?50:80,chest?49:80)
 const size=chest?.71:.88
 g.scale(size,size)
 glowAt(g,glint,0,0,32,.9)
 dot(g,0,0,17,'#0b0812')
 arc(g,16,gradient(-9,-14,10,15,'#ffffff',gold,'#583127',gold),2.6)
 dot(g,0,0,13,gradient(-7,-11,6,13,deep,'#080e1e',deep))
 for(let j=0;j<4;j++){
  lozenge(g,0,16,3,gold,glint)
  g.rotate(tau/4)
 }
 glowAt(g,glint,0,0,15,.76)
 plate(seals[shape],gradient(0,-9,0,11,'#ffffff',glint,'#ffffff'))
 star(g,-10,-12,6,'#ffffff')
 cache.set(id,canvas)
 return canvas
}
export function setArt(g,t,x,y,n){
 if(themes[t.set])g.drawImage(overlay(t.set,t.slot===2),x,y,n,n)
}
