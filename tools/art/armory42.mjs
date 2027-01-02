/** Original transparent 2:3 inventory art. Gilt iron, lacquer, woven cords.
 * Run from the project root with node tools/art/armory42.mjs. */
import sharp from 'sharp'
const gradient=(name,stops,vec='x2="1" y2=".26"')=>'<linearGradient id="'+name+'" '+vec+'>'+stops.split(' ').map((c,i,a)=>'<stop offset="'+i/(a.length-1)+'" stop-color="#'+c+'"/>').join('')+'</linearGradient>'
const gold=gradient('g','663015 c38033 fff3ae d69b51 6d3419 f4c982 fff6ca 915020')
const defs=gold+gradient('s','211c25 878187 f8f1da 9399a1 34303c 14111b 575968 b39172')+
 gradient('r','3d0d14 b72e18 f24922 99191a 2b080d 720f12 b6391e')+
 gradient('l','161319 443339 1b141a 362023 563c37 1b1219 0d0d12')+
 gradient('d','e7b16e 7d371a 24151a 0a080e','x1="0" x2=".05" y2="1"')+
 gradient('v','c64728 65171a 400b14 170b12','x1="0" x2=".18" y2="1"')+
 gradient('k','57414a 302731 100e15 050710','x1="0" x2=".02" y2="1"')+
 '<radialGradient id="j" cx=".37" cy=".32" r=".71"><stop stop-color="#fff7c5"/><stop offset=".25" stop-color="#ff6015"/><stop offset=".62" stop-color="#aa1106"/><stop offset="1" stop-color="#320c1b"/></radialGradient>'
const fill=c=>c.length===1?'url(#'+c+')':c
const path=(d,c,stroke='none',w=1)=>'<path d="'+d+'" fill="'+fill(c)+'" stroke="'+fill(stroke)+'" stroke-width="'+w+'"/>'
const oval=(x,y,a,b,c,s='none',w=1)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+a+'" ry="'+b+'" fill="'+fill(c)+'" stroke="'+fill(s)+'" stroke-width="'+w+'"/>'
const group=(t,s)=>'<g transform="'+t+'">'+s+'</g>'
const at=(x,y,s)=>group('translate('+x+' '+y+')',s)
const rep=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('')
const pair=s=>s+group('translate(320 0) scale(-1 1)',s)
const star=(r,c)=>path('M0 -'+r+' L2 -2 '+r+' 0 2 2 0 '+r+' -2 2 -'+r+' 0 -2 -2Z',c)
const jewel=(r=16)=>oval(0,0,r,r,'d','g',2)+rep(8,i=>group('rotate('+i*45+')',path('M0 -'+(r+7)+' L4 -'+(r-1)+' 0 -'+(r-5)+' -4 -'+(r-1)+'Z','g')))+oval(0,0,r*.68,r*.68,'j','#fff0a2',1.6)
const fringe=(x,y,n)=>at(x,y,oval(0,2,6,8,'g')+rep(17,i=>path('M0 5 Q'+(i-14)+' '+n*.6+' '+(i*1.5-6)+' '+(n-Math.cos(i)*9),'none',['#661515','#ba211b','#7c0f13','#eb4e23'][i%4],2.7))+oval(0,10,6,4,'g'))
const blade=group('translate(81 336) rotate(33)',
 path('M-20 -18 L-22 -270 Q-22 -325 19 -388 Q10 -330 16 -255 L24 -16Z','s','#411b10',3)+
 path('M-20 -18 L-22 -270 Q-22 -325 19 -388 Q-15 -305 -8 -247 L-6 -13Z','#fff6d6')+
 path('M-12 -23 L-14 -269 Q-12 -324 13 -366 Q-6 -299 -3 -236 L-2 -23Z','k')+
 path('M3 -32 L-1 -286 9 -321 12 -75Z','v')+
 path('M15 -36 L10 -280 7 -317 16 -262 22 -30Z','g')+
 path('M18 -39 Q26 -70 31 -79 L12 -62 10 -137 2 -104 -9 -122 -1 -54 -21 -77 -17 -23Z','d','g',3)+
 rep(6,i=>at(3,-140-i*20,path('M-4 -8 Q7 -3 4 7 Q-8 0 -4 -8Z','g')))+
 path('M0 -42 L5 -90 12 -70 6 -39Z','j','g',2)+
 path('M-11 4 L-9 104 9 104 12 4Z','l','g',2)+
 rep(9,i=>at(0,7+i*10,path('M-11 -6 L10 1 10 9 -11 1Z','r','#39130b',1)+path('M10 -5 L-10 3 -11 9 10 2Z','v','#df9543',1)))+
 path('M-14 86H14L17 100 0 115 -17 100Z','g','#44160b',2)+at(0,99,jewel(7))+
 path('M-57 -46 Q-49 -18 -17 -25 L0 -37 25 -20 Q48 -17 58 -38 L53 -11 15 0 8 17 -12 17 -16 2 -47 -11Z','d','g',4)+
 path('M-57 -46Q-22 -4 0 -37 Q17 -4 58 -38 L49 -19 20 -15 0 2 -20 -17 -48 -20Z','g')+
 at(0,-13,jewel(19))+at(-24,-271,star(19,'#fff6c8')))+
 path('M26 422 Q51 454 82 412 T129 384','none','#be3015',5)+fringe(130,382,75)
const coat=
 pair(path('M97 160L33 411 85 436 131 457 160 368 160 152Z','l','#4a2020',3)+
 path('M100 171Q87 320 47 414L82 431 121 227Z','r','g',3)+
 path('M104 290L74 419 108 439 129 369Z','k','g',2))+
 path('M59 129L122 62H198L261 129 222 253 240 337 160 413 80 337 98 253Z','l','g',5)+
 rep(7,i=>at(160,332-i*29,rep(8,j=>at((j-3.5)*(18+(i>4?3:0)),-Math.abs(j-3.5)*6,path('M-10 -14L10 -14 9 12 0 21 -9 12Z',i%2?'k':'l','#ad7850',1.6)+path('M-7 2L0 12 7 2 0 17Z',i%3?'#694b34':'g')+oval(0,0,2.2,2.2,'g')))))+
 pair(path('M85 95L102 38 160 29V126Z','v','g',3))+
 oval(160,54,54,21,'#0e0d13','g',4)+
 pair(path('M82 98L114 50 Q126 100 177 120L148 181 77 136Z','r','g',3)+
 path('M72 99L160 158V226L83 181Z','k','g',3)+
 path('M77 121L161 172 158 197 103 164Z','d','g',3)+
 path('M104 54Q114 109 159 137L144 116 117 48Z','g'))+
 path('M204 45Q172 113 68 157L87 190Q195 139 224 76Z','v','g',4)+
 path('M213 64Q178 125 87 168','none','#fbc17d',3)+
 pair(path('M109 111Q77 77 36 91L9 204 69 245 102 192Z','k','g',4)+
 rep(4,i=>at(0,-i*26,path('M16 187 L74 159 104 175 83 201 Q52 218 4 197Z',i===3?'v':'k','g',3)+
 path('M8 198L60 197 96 172 75 200 50 208Z','g')+oval(66,188,3.5,3.5,'g')))+
 path('M8 101Q40 106 89 73L116 98 81 124Q48 143 8 101Z','g','#411407',2)+
 path('M19 108L80 86 108 99 75 119Z','k')+at(74,102,jewel(12)))+
 at(160,174,jewel(24))+
 path('M80 245 Q157 269 240 245 L238 301 Q152 327 82 301Z','r','g',4)+
 path('M79 257L159 275 241 257 243 281 158 299 77 281Z','l','g',3)+
 rep(7,i=>at(91+i*23,274+12*Math.sin(i*.52),oval(0,0,5,6,'g')))+
 at(160,283,jewel(24))+fringe(205,304,99)+at(97,89,star(19,'#fff8d7'))+at(174,264,star(16,'#fffbe2'))
for(const [name,body] of [['riverBlade',blade],['riverCoat',coat]]){
 const svg='<svg width="960" height="1440" viewBox="0 0 320 480" xmlns="http://www.w3.org/2000/svg"><defs>'+defs+'</defs>'+body+'</svg>'
 // Work from the generated vectors at 3x. Recessed edges, fine hammer
 // marks and angled light bands keep the metal legible at icon size.
 const rgba=await sharp(Buffer.from(svg)).resize(320,480).ensureAlpha().raw().toBuffer()
 for(const metal of ['','Steel']){
  const data=Buffer.from(rgba)
  let seed=431
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  for(let i=0;i<data.length;i+=4){
   if(!data[i+3])continue
   const x=i/4%320,y=Math.floor(i/1280),r=rgba[i],g=rgba[i+1],b=rgba[i+2]
   const light=1+.13*Math.sin(x*.026+y*.034)+.065*Math.sin(y*.185-x*.11)+.05*Math.sin(x*.106+y*.23)
   const noise=(random()-.5)*.32
   const bevel=(g-(rgba[i-1283]??g))*.34
   const silver=metal&&g>r*.46&&r>64
   for(let j=0;j<3;j++){
    const tone=silver?g*[.92,1.03,1.19][j]:[r,g,b][j]
    data[i+j]=Math.max(0,Math.min(255,Math.round(tone*(light+noise)+bevel)))
   }
  }
  await sharp(data,{raw:{width:320,height:480,channels:4}}).webp({quality:91,alphaQuality:100}).toFile('public/'+name+metal+'.webp')
 }
}
