/** Original miniature for the character and inventory panels. From the repo root
 * run node tools/art/folio45.mjs. All strokes and pigments are procedural. */
import sharp from 'sharp'
import {seedRng} from '../../src/core.js'
const rng=seedRng(754)
const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
const color=s=>s==='none'?s:/^[a-f0-9]{6}$/.test(s)?'#'+s:'url(#'+s+')'
const path=(d,c,l='none',w=1,o=1)=>`<path d="${d}" fill="${color(c)}" stroke="${color(l)}" stroke-width="${w}" opacity="${o}"/>`
const e=(x,y,a,b,c,o=1)=>`<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${color(c)}" opacity="${o}"/>`
const g=(t,s)=>'<g transform="'+t+'">'+s+'</g>'
const at=(x,y,s)=>g('translate('+x+' '+y+')',s)
const stops=s=>s.split(' ').map((c,i,a)=>'<stop offset="'+i/(a.length-1)+'" stop-color="#'+c.slice(0,6)+'" stop-opacity="'+(c.length>6?parseInt(c.slice(6),16)/255:1)+'"/>').join('')
const linear=(k,s,h=false)=>'<linearGradient id="'+k+'" x2="'+(h?1:0)+'" y2="'+(h?0:1)+'">'+stops(s)+'</linearGradient>'
const glow=(k,s)=>'<radialGradient id="'+k+'">'+stops(s)+'</radialGradient>'
const defs=linear('sky','0b1925 295567 799991 eac385 315457')+glow('sun','fff5b6 ffe097a8 ffe6b300')+
 glow('mist','fff5d77a fff9d900')+glow('lamp','ffffcc f284288c ffac4400')+
 linear('fade','071019ff 071019ce 07111a00 07111a00 07111a66 07111aec',true)+
 linear('floor','08111b00 08111be8')+linear('rock','172f39 0d1d26')+linear('roof','355560 101a21 704e31')+
 linear('gold','532912 f7d38a fffad3 ac692d 66321c f1c47c 87491c')+linear('j','c8ffda 55cebc 08717b 08252d')+
 linear('steel','f3fffb 82a7af 38495a 29313c',true)+linear('steel2','d7f8fe 7f9ca9 223944',true)+
 linear('r','ffcd90 f65032 b31a1b 4d0811 f84020')+glow('red','ffc866 f53d19 5c080c')+
 glow('disc','465e5e 152529 05080d')+glow('green','a7ffff 16add4 064450')+
 linear('wave','325459 112129 060e19')+linear('sand','704f2e 1c2428 131921')
const draw=async(name,w,h,body,noise=0,quality=91)=>{
 const svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'"><defs>'+defs+'</defs>'+body+'</svg>'
 const raw={width:w,height:h,channels:4}
 const data=await sharp(Buffer.from(svg)).ensureAlpha().raw().toBuffer()
 for(let n=0;n<data.length;n+=4){
  const offset=(rng()+rng()-1)*noise
  for(let c=0;c<3;c++)data[n+c]=Math.min(255,Math.max(0,data[n+c]+offset))
 }
 await sharp(data,{raw}).webp({quality}).toFile('public/'+name+'.webp')
}
const mountain=(base,height,scale,c)=>{
 const ridge=x=>base-height*(Math.abs(Math.sin(x/scale+.19*base))**2+.19*Math.sin(.052*x)+.07*Math.cos(x*.122)+.025*Math.sin(x*.9))
 let y=0
 const shape=repeat(601,i=>{y=.52*y+rng()-.5;return 'L'+i*2+' '+(ridge(i*2)+y*7)})
 return path('M0 320'+shape+'V320Z',c)+repeat(550,i=>{
  const x=rng()*1200,y=ridge(x)+6,h=rng()*46
  return path('M'+x+' '+y+'l'+(-.23*h)+' '+h+' 8 -19Z',i%3?'142939':'c8e4d2','none',0,.12)
 })
}
function pine(x,y,h,c){
 return g('translate('+x+' '+y+') scale('+h/100+')',path('M-2 0L0 -100 3 0Z',c)+repeat(23,i=>{
  const u=i/23,w=(i%2?1:-1)*(2+u*25)*(.7+.6*rng()),b=-98+u*85
  return path('M0 '+b+'l'+w+' '+(4+u*5)+' -4 -5 5 2 -3 -5 4 3 0 -3L0 '+(b+9),c)
 }))
}
function tower(x,y,scale){
 const storey=(i)=>g('translate(0 '+(-i*39)+') scale('+(1-i*.081)+' 1)',
  path('M-27 0V-38H27V0Z','2c2622')+
  repeat(7,n=>at(-23+n*7,0,path('M0 -4V-26H4V-4Z',n%3===0?'e4a85b':'85482b')+path('M2 -26V-4M0 -19H4','none','362724',.8)))+
  path('M-50 -6Q0 0 50 -6L40 -2H-40Z','121b21','936638')+
  path('M-37 0V-19M37 0V-19M-37 -13H37','none','251814',2)+
  path('M-72 -50Q-36 -37 -7 -66L0 -83 7 -66Q35 -37 72 -50Q58 -36 37 -32H-37Q-56 -35 -72 -50Z','roof','101c23',2)+
  path('M-72 -51Q-32 -38 0 -77Q32 -38 72 -51M-58 -43Q0 -34 58 -43','none','d4b178',1.5)+
  repeat(11,j=>path('M'+(j-5)*4+' -58l'+(j-5)*5+' 18','none','12202a',1))+
  [-1,1].map(s=>at(58*s,-43,path('M0 0V18','none','291d16',1.6)+e(0,12,17,18,'lamp')+e(0,12,2.6,4.5,'ffde85'))).join(''))
 return g('translate('+x+' '+y+') scale('+scale+')',path('M-43 0H43V12H-43Z','142229')+repeat(4,storey)+path('M0 -196V-218','none','181c20',2)+e(0,-210,3,4,'f2b471'))
}
const painting=path('M0 0H1200V320H0Z','sky')+e(735,142,320,268,'sun')+e(735,120,70,70,'fff2b6')+
 repeat(66,()=>e(rng()*1200,rng()*217,rng()*184+27,rng()*11+1,'mist',rng()*.67))+
 mountain(210,100,98,'607e81')+e(544,194,730,88,'mist')+mountain(250,118,155,'325158')+
 e(730,240,620,65,'mist')+path('M0 242H1200V320H0Z','wave')+
 repeat(280,()=>e(775+(rng()-.5)*535,244+rng()*76,rng()*34,.7+rng()*.62,'fbc575',.48*rng()))+
 path('M100 280L458 174 565 174 619 192 684 206 703 230 768 250 806 260 758 266 221 296Z','rock')+
 tower(664,216,.80)+tower(493,177,.5)+repeat(42,()=>{const x=rng()*135+443;return pine(x,172+(x-469)*.24,24+rng()*81,'102832')})+
 repeat(42,()=>{const x=rng()*335+830;return pine(x,279-(x-830)*.22,24+rng()*127,'0e2229')})+
 path('M1200 103L1076 178 977 202 900 250 730 292 576 320H1200Z','0b1922')+
 repeat(158,i=>{const x=rng()*485+301;return e(x,rng()*12+217+(x-585)*.094,rng()*2.9,1.4,i%5?'f0ad53':'fff7cd',rng())})+
 repeat(9,i=>at(790+12*i,59+Math.sin(i)*12+i*3,path('M-9 -3Q-4 -5 0 0Q4 -7 9 -6L0 2Z','18313b')))+
 path('M0 0H1200V320H0Z','fade')+path('M0 233H1200V320H0Z','floor')
await draw('moonHarbor',1200,320,painting,13)
// Cloisonné badges. A repeating folded wing, a glass cabochon and separate inlays.
const mirror=s=>s+g('scale(-1 1)',s)
const flash=(x,y,r)=>at(x,y,g('scale('+r+')',path('M0 -1Q.09 -.09 .8 0Q.09 .09 0 1Q-.09 .09-.8 0Q-.09-.09 0-1','fffbe1')))
const rim=e(0,4,71,71,'06090e')+e(0,0,69,69,'gold')+e(0,0,65,65,'sand')+
 repeat(24,i=>g('rotate('+i*15+')',path('M0 -65L4 -61 0 -57 -4 -61Z','gold')))+
 e(0,0,58,58,'gold')+e(0,0,55,55,'disc')+
 mirror(path('M-7 -62Q-48 -92 -80 -36L-66 -43Q-95 -16 -74 18L-69 6Q-64 48 -35 47Q-61 17 -50 -26Q-38 -51 -7 -62Z','gold','24160c',2)+
 path('M-11 -61Q-36 -66 -62 -49L-41 -54Q-65 -32 -70 -13Q-63 -13 -61 0L-68 -6Q-64 26 -45 41Q-64 -5 -46 -35Z','442611')+
 path('M-77 -10Q-63 -51 -26 -60M-71 -3Q-69 23 -51 37','none','ffde99',2.2))+
 path('M-21 60L0 53 21 60 0 78Z','gold','512d13',2)+path('M-9 61L0 57 9 61 0 71Z','j','351c11',2)
const sword=g('rotate(39)',
 path('M0 -73L13 -42 9 32H-9L-13 -42Z','steel','301e14',4)+
 path('M0 -73V24L-9 26 -11 -40Z','fff6da')+
 path('M0 -58L6 -40 3 23H-3L-6 -40Z','steel2')+
 path('M0 -40L2 8 0 13 -2 8Z','ffc978')+path('M-5 29H5V73H-5Z','gold','381c12',2)+
 repeat(5,i=>path('M-6 '+(44+i*5)+'l12 -4','none','542718',3))+
 mirror(path('M0 42L-16 34 -35 39 -31 27 -41 16 -12 21 -15 8 0 22Z','gold','31170e',2)+path('M-33 21L-18 30 -9 29','none','fff6ba',2))+
 e(0,31,11,11,'gold')+e(0,31,8,8,'red')+e(0,72,7,7,'gold')+flash(-11,-33,17))
const blood=e(0,0,52,53,'4a0b10')+
 path('M0 -62C-10 -26 -44 -16 -40 16C-35 60 36 62 41 15C44 -16 9 -25 0 -62Z','r','gold',4)+
 path('M1 -42L28 12 17 34 -17 31 -30 3Z','red')+
 path('M-4 -35L-34 5 -26 20 -16 -3Z','ffb578')+
 path('M8 -23L36 2 30 26 21 32 27 8Z','9d0005')+
 path('M-21 29Q7 52 25 24Q2 37 -21 29','ff8c47')+flash(-23,-6,18)
const lotus=repeat(8,i=>g('rotate('+i*45+')',path('M0 -57Q27 -24 0 -8Q-27 -24 0 -57Z','j','gold',2)+path('M0 -55L5 -22 0 -10Z','e0fffd')))+
 e(0,0,22,22,'gold')+e(0,0,18,18,'green')+flash(-5,-7,13)
for(const [name,inlay] of Object.entries({Blade:sword,Life:blood,Spell:lotus}))
 await draw('seal'+name,192,192,at(96,96,rim+inlay+flash(-42,-48,11)),6,95)
// One openwork corner, reflected at draw time. Keep the inside transparent.
const curl=path('M4 3H166L130 10H98L85 18H48L30 37 21 62 13 49 6 90Z','gold','261b0e',2)+
 path('M12 8H123L79 13H43L20 34 14 54Z','412619')+
 path('M23 39C42 24 44 10 66 21C81 29 65 48 55 39C51 35 53 29 59 31Q56 38 64 35Q71 26 59 25C44 23 39 49 17 57Z','gold','452917',1.2)+
 path('M50 17Q67 12 82 22T140 12Q118 27 88 31L96 36Q75 36 70 27Z','gold','5f3c20')+
 path('M21 9L49 13 26 29Z','gold')+e(18,17,12,12,'sand')+e(18,17,9,9,'gold')+e(18,17,6,6,'j')+flash(16,15,6)
await draw('giltCorner',174,98,curl,8,94)
