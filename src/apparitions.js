/** Painted in local coordinates. The same forms live on the cast scroll and in
 * the world. All paths are static, only joints, growth and trajectories move. */
import {PI,tau,sin,cos,px,out,glowAt,shade,poly,line,dot,arc,star} from './ink.js'

export const tones={
 1:['#260e13','#cf5127','#ffb533','#fff0ad'],
 2:['#111434','#544cda','#76cfff','#ffeca9'],
 3:['#031d28','#09846b','#42f9b6','#fffbd4'],
 4:['#062339','#008b9e','#66ffe3','#ffedc1'],
 7:['#281024','#bd3848','#ffa858','#fff2ba'],
 8:['#071535','#2b64cd','#67dbff','#efffff'],
 9:['#291731','#e88227','#ffcf59','#fffbe0'],
 10:['#0a1041','#4041b8','#46eeff','#ffd6fc'],
 11:['#320f22','#b41638','#ff756c','#ffe4a3'],
 12:['#150f22','#dc2712','#ff8235','#fff198'],
 13:['#120f35','#6354cb','#66f2dd','#fff3c9']
}
const cache=new Map()
function ink(g,d,fill,edge,width=.6){
 let p=cache.get(d)
 if(!p){p=new Path2D(d);cache.set(d,p)}
 if(fill){g.fillStyle=fill;g.fill(p)}
 if(edge){g.strokeStyle=edge;g.lineWidth=width;g.stroke(p)}
}
export function wash(g,x,y,X,Y,...colors){
 const a=g.createLinearGradient(x,y,X,Y)
 colors.forEach((c,i)=>a.addColorStop(i/(colors.length-1),c))
 return a
}
const ivory='#fffae2',gold='#ffd581'
function dragon(g,t){
 // Stag horns, a wind-blown mane, two whiskers and a hinged lower jaw.
 g.rotate(-.28+.21*out(px(t*2)))
 const bronze=wash(g,0,-67,0,25,ivory,'#ef9421','#63160a','#ffc057')
 for(let i=0;i<9;i++){
  g.save();g.translate(-19-i*3,-28+i*8);g.rotate(.38-.11*i+.09*sin(t*6-i))
  g.scale(.81+.22*sin(i*2),.81)
  ink(g,'M18 9 Q-27 13 -81 -29 Q-56 1 -41 -1 L-52 4 Q-17 26 18 9',bronze,gold)
  g.restore()
 }
 ink(g,'M5 -26 L-21 -54 -58 -65 -33 -64 -54 -86 -22 -66 -25 -83 -13 -59 3 -45 3 -63 20 -30',bronze,gold,1.3)
 ink(g,'M-41 -17 L-70 -49 -21 -32 Q11 -48 39 -23 L65 -4 82 -5 90 7 77 19 Q45 3 29 11 L6 38 -32 44 -15 21 -53 27 -28 8 -66 -10 Z',bronze,gold,1.5)
 ink(g,'M-35 -15 Q7 -4 27 -16 L13 -15 6 -31 37 -15 Q50 -1 75 2 L39 2 24 -9 Q24 2 -14 5 L2 -6 Z','#692014',gold)
 ink(g,'M8 -15 L34 -10 Q22 -2 8 -15 M45 8 L51 22 56 10 M63 12 L70 29 75 15',ivory)
 g.save();g.translate(27,10);g.rotate(.49*sin(PI*px(t/.85)))
 ink(g,'M-26 40 Q-4 3 6 3 Q19 28 55 17 L59 10 63 21 56 31 28 30 -7 52 2 29 Z',bronze,gold,1.1)
 g.restore()
 ink(g,'M78 8 C109 3 101 64 44 58 Q13 54 0 76 M71 9 Q104 24 111 -9',null,gold,1.2)
 glowAt(g,'#ff8b2d',25,-11,39,.8);star(g,25,-11,10,ivory,.32)
}
function starfall(g,t){
 g.rotate(t*1.6)
 dot(g,0,0,52,wash(g,-33,-48,32,43,ivory,'#489cff','#241675','#a971ff'))
 arc(g,53,gold,2)
 for(let j=0;j<3;j++){
  g.rotate(PI/3);ink(g,'M-52 0 Q0 23 52 0 M-52 0 Q0 -24 52 0',null,'#e6faff',1.4)
 }
 g.scale(1,.29);arc(g,99,gold,3);arc(g,91,'#fff9cd',1.3);dot(g,99,0,9,ivory)
}
function fist(g,t){
 g.rotate(.29-.6*px(t*2))
 const jade=wash(g,0,-45,0,54,'#e0ffdc','#29bf8d','#154254','#5cffc1')
 ink(g,'M-48 -22 L-61 6 -42 50 -31 79 30 73 35 46 56 18 51 -41 Z',jade,ivory,1.7)
 for(let i=0;i<4;i++){
  g.save();g.translate(-48+i*26,-43+3*(i-1)**2)
  ink(g,'M0 0 L6 -11 21 -10 25 -4 24 26 9 32 2 24 Z',jade,ivory,1.8);g.restore()
 }
 ink(g,'M-57 6 L-37 -17 6 -10 -3 8 -31 12 -14 37 Z M-36 51 L36 45 34 65 -32 73 Z',jade,gold,2)
}
function wave(g,t){
 for(let i=0;i<3;i++){
  g.save();g.translate(-70+55*i,15*cos(6*t+i*2));g.scale(.78,.83+.18*sin(t*5+i))
  ink(g,'M-77 56 Q-41 51 -20 -16 C3 -95 77 -91 83 -29 Q58 -58 39 -28 Q23 0 56 23 L109 52 Q23 36 -77 56',wash(g,0,-72,0,58,'#e5ffff','#16cfc0','#064477','#11ced7'),ivory)
  ink(g,'M-48 48 Q-12 33 8 -27 Q28 -68 68 -49 M-23 48 Q6 44 17 -4 Q21 29 57 37',null,'#befffb',1.8)
  for(let j=0;j<8;j++)dot(g,50+j*6,-58+2*j+12*sin(t*5+j*2),1+j%3,ivory)
  g.restore()
 }
}
function lyre(g,t){
 const brass=wash(g,-70,-58,50,47,gold,'#b64d20',ivory,'#9c3210',gold)
 for(let j=-4;j<=4;j++){
  const a=px(1-Math.abs(j+4-t*14)*.7),x=j*10
  line(g,[x,-42,x+3*a,3,x*.54,62],j%2?gold:ivory,.8+1.6*a)
  glowAt(g,gold,x,0,11,a,69)
 }
 for(const side of [-1,1]){
  g.save();g.scale(side,1)
  ink(g,'M0 52 Q91 36 49 -41 C15 -87 72 -85 90 -87 Q75 -63 57 -64 C124 27 54 61 0 76 Z',brass,gold,1.4)
  ink(g,'M8 57 Q93 31 61 -29 M34 57 Q87 32 78 -11',null,ivory)
  g.restore()
 }
 line(g,[-63,-43,63,-43],gold,5);star(g,0,60,21,ivory)
}
function ice(g,t){
 g.rotate(.33*t)
 for(let i=0;i<6;i++){
  g.rotate(PI/3)
  const k=.6+.4*out(px((t-i%2*.09)*3))
  g.save();g.scale(k,k)
  ink(g,'M0 0 L-12 -57 0 -109 12 -57 Z M0 -32 L-30 -58 -22 -38 0 -23 22 -38 30 -58 Z',wash(g,-10,0,10,0,'#84fcff','#387edb','#f5ffff','#499fff'),ivory,1)
  ink(g,'M0 -60 L-14 -75 -9 -58 0 -53 9 -58 14 -75 Z M0 -23 L-25 -30 0 -38 25 -30 Z','#c9faff',ivory)
  line(g,[0,-8,0,-99],'#cfffff',1.3);g.restore()
 }
 star(g,0,0,54,ivory,t);glowAt(g,'#53dfff',0,0,63,.75)
}
function sunrise(g,t){
 glowAt(g,'#ff8b22',0,0,133,.91)
 g.rotate(t*.31);dot(g,0,0,44,wash(g,0,-45,0,45,'#ffffec','#f6b33d','#e14b13'))
 arc(g,49,gold,1.5);arc(g,54,ivory,.7)
 for(let j=0;j<24;j++){
  g.rotate(tau/24)
  const r=(j%3?74:111)+sin(t*6+j)*5
  poly(g,[0,-r,-7,-54,0,-60,7,-54],j%3?gold:ivory)
  poly(g,[0,-r,-4,-55,0,-60],'#df8218')
 }
 star(g,0,0,52,ivory,-t*.31)
}
function whale(g,t){
 // A humpback breaching, fins and tail on independent beats.
 const sea=wash(g,0,-45,0,36,'#a3fffa','#1764af','#332386','#92e8ff')
 g.rotate(-.38+.26*sin(t*3))
 g.save();g.translate(-62,-11);g.rotate(.37*sin(t*6))
 ink(g,'M10 14 Q-26 1 -43 -30 Q-75 -35 -86 -70 Q-54 -67 -39 -50 Q-35 -74 -2 -84 Q-7 -49 -31 -32 Q-17 -12 13 -9',sea,'#a5ffff',1.1)
 g.restore()
 ink(g,'M-63 -20 C-33 4 18 -60 95 -24 Q124 -7 76 21 Q23 54 -63 -2 Z',sea,'#b0ffff',1.5)
 ink(g,'M-27 11 Q41 25 103 -12 Q94 24 46 31 Q13 36 -27 11',wash(g,0,5,7,34,'#9bbaff','#ffefff','#5196ff'))
 ink(g,'M21 22 Q60 27 100 -9 M31 27 Q63 32 94 1 M-41 -10 Q29 -41 77 -27',null,'#5fdcfe',1)
 g.save();g.translate(24,12);g.rotate(.24*sin(t*6))
 ink(g,'M0 0 Q-15 42 -73 44 Q-28 24 -13 0',sea,'#9ffffa',1.2);g.restore()
 for(let j=0;j<14;j++)dot(g,j*8-50,-6-14*sin(j*.23)+5*sin(j*34),.6+j%3*.45,'#81faff')
 glowAt(g,'#ffe7ff',63,0,14);star(g,63,0,5,ivory)
}
function rose(g,t){
 for(let ring=0;ring<3;ring++){
  const s=(1-ring*.28)*(.16+.84*out(px((t-ring*.07)*2.6)))
  g.save();g.scale(s,s);g.rotate(.2*t*(ring%2?1:-1)+ring*.55)
  const fill=wash(g,0,-98,0,0,'#ffd2a5','#f84d59','#a40a35','#4b1134')
  for(let j=0;j<7;j++){
   g.rotate(tau/7)
   ink(g,'M0 0 C-65 -35 -55 -94 -11 -88 C33 -115 77 -61 0 0',fill,'#ffcb96',1.1)
   ink(g,'M-41 -64 Q-7 -74 26 -39 M-21 -75 Q4 -76 22 -57',null,'#ffe2c880',1.3)
  }
  g.restore()
 }
 glowAt(g,gold,0,0,28);for(let i=0;i<17;i++)dot(g,cos(i*2.4)*i,sin(i*2.4)*i,1.9,ivory)
}
function cleave(g,t){
 g.rotate(-.86+.24*px(t*2))
 for(let i=0;i<4;i++){
  g.translate(0,8+i*3)
  ink(g,'M-137 24 Q2 -47 133 -49 Q74 -19 33 -7 L67 -22 Q-16 -20 -137 24',wash(g,-137,24,133,-49,'#c7271600',i===0?'#fff7b3':i===1?'#ff841a':'#bc2616',i===0?'#ffec78':'#d41a08b0'))
 }
}
function moth(g,t){
 const wing=wash(g,0,-72,0,57,'#fffdd3','#51f0ec','#1558ac','#b8a4ff','#72ffd5')
 for(const side of [-1,1]){
  g.save();g.scale(side*(.62+.38*cos(12*t)),1)
  ink(g,'M0 0 Q21 -62 96 -69 Q96 -11 38 -2 Q76 7 53 33 Q38 37 40 70 Q33 46 13 37 Z',wing,'#acfdf5',1.8)
  ink(g,'M1 1 Q52 -19 94 -68 M3 3 Q42 15 40 61 M3 3 L49 15 M1 -3 Q54 -60 89 -64 M4 0 Q52 -39 60 -29',null,'#cefaff',1.2)
  for(let i=0;i<4;i++)dot(g,50+i*11,-12-i*i*4,3,ivory)
  star(g,29,18,9,gold,.68);g.restore()
 }
 ink(g,'M0 0 Q-5 -26 -19 -27 M0 0 Q5 -26 19 -27',null,ivory,1.5)
 star(g,0,0,22,ivory)
}
export const spirits={1:dragon,2:starfall,3:fist,4:wave,7:lyre,8:ice,9:sunrise,10:whale,11:rose,12:cleave,13:moth}
