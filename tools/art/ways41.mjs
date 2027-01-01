// Vector silhouettes, bevels, sparks and mottled metal. Run from the project root.
import sharp from 'sharp'
import fs from 'node:fs'
const data=JSON.parse(fs.readFileSync('src/design.json')), roster=[1,11,12,9,8,13,7,10]
const colors=['#fc7036','#ce3453','#ff7d22','#49d6cb','#ff5221','#fbb54d','#cc6afa','#33baf4']
let seed,rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const G='url(#gold)',B='url(#body)',W='url(#hot)',D='#170f1c',L='#fff3b7',A='#ffdd97'
const p=(d,f=B,s=L,w=1.2)=>`<path d="${d}" fill="${f}" stroke="${s}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`
const l=(d,s=L,w=2)=>p(d,'none',s,w)
const o=(x,y,r,f=B,s=L,w=1.4)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" stroke="${s}" stroke-width="${w}"/>`
const t=(a,x=85,y=85,r=0,z=1)=>`<g transform="translate(${x} ${y}) rotate(${r}) scale(${z}) translate(-85 -85)">${a}</g>`
const loop=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
const star=(x,y,z=1)=>t(p('M85 39L88 80L114 85L88 89L85 130L82 89L55 85L82 81Z','#fffee2','none'),x,y,28,z)
const gem=(x=85,y=85,z=1)=>t(p('M85 30L115 78L85 140L55 78Z',G)+p('M85 41L106 78L85 123L64 78Z',W)+p('M85 41V123L106 78Z','#350e2377','none')+star(73,66,.48),x,y,0,z)
const spark=(x=85,y=85)=>loop(42,()=>{let a=rand()*6.28,r=20+rand()*80;return t(p('M85 75L87 90L85 96L83 85Z',rand()<.3?'#fffbd7':'#ffad4d','none'),x+Math.sin(a)*r,y-Math.cos(a)*r,a*57.3,.07+rand()*.57)})
const ring=(r=55)=>o(85,85,r,'none',A,2)+o(85,85,r-5,'none',A,.65)+loop(12,i=>t(p('M85 '+(80-r)+'l3 6 -3 5 -3 -5Z',G,'none'),85,85,i*30))
const plume=p('M74 136Q32 115 51 64Q50 86 64 86Q49 43 85 8Q72 49 95 64Q101 53 98 36Q145 88 112 126L85 147Z',B)+p('M80 135Q52 99 79 69Q74 84 87 85L90 63Q117 117 80 135',W,'#ffd382')+l('M52 46Q22 94 46 116M123 60Q145 100 119 127',A,1.3)
const shield=p('M85 18Q57 38 25 39Q25 115 85 153Q145 115 145 39Q113 38 85 18',G,D,4)+p('M85 24Q58 42 31 43Q35 114 85 146Q135 114 139 43Q112 42 85 24',G)+p('M85 36Q62 49 43 50Q46 102 85 133Q124 102 127 50Q108 49 85 36Z',B,D,3)+p('M85 38V129Q48 95 45 51Z','#fff3bd47','none')+l('M41 49L85 85L129 49M55 105L85 85L115 105',A,2)+gem(85,82,.74)
const slash=p('M-8 162Q75 24 175 18Q59 48 -8 162',W,'#ffe8bb',1)+l('M10 119Q58 24 165 23',A,1.5)
const sword=p('M78 110L75 37L85 4L95 37L92 110Z',G)+p('M85 10L85 109L78 108L77 39Z','#fffad9')+p('M80 110H90V150L85 162L80 150Z',G)+p('M52 102L85 111L118 102L111 116L85 120L59 116Z',G,D,2)+gem(85,114,.39)
const wing=p('M79 108Q47 44 4 25L16 53L39 65L12 57L28 77L48 83L24 81Q35 106 79 108',G)+l('M12 35L60 79M23 67L65 91M41 93L66 102',D,2)
const wings=wing+'<g transform="translate(170 0) scale(-1 1)">'+wing+'</g>'
const gate=p('M23 146V46L85 13L147 46V146Z',G,D,4)+p('M39 144V50L85 27L131 50V144Z',D)+p('M49 144V59L85 37L121 59V144Z',B)+loop(2,i=>t(p('M42 143V55L82 35V120Z',G)+p('M48 130V58L76 44V116Z',B),85,85,0,i?-1:1).replace('rotate(0) scale(-1)','rotate(0) scale(-1 1)'))+l('M85 35V142','#fffcde',5)+star(85,126,1.1)
const fireball=t(plume,85,85,0,1.22)+o(85,108,32,W)+star(77,103)
const meteor=t(fireball,92,75,40,1.1)+t(slash,56,74,0,.8)
const bird=t(wings,85,78,24,1.08)+t(plume,85,87,180,.82)+p('M82 108L67 135L80 129L85 163L89 129L104 135L90 108',G)+p('M75 73Q73 32 104 48L115 57L96 56L90 91Z',G)+star(86,48,.4)
const palm=p('M4 127L44 101L75 95L110 79Q121 80 111 91L86 106L113 99L149 77Q160 74 155 87L118 121L80 133L53 156Z',G,D,3)+l('M44 102L83 109L110 83M82 113L120 105L149 83',L)
const disc=o(85,85,61,G,D,4)+o(85,85,54,B)+ring(49)+loop(6,i=>t(p('M85 32L94 75L85 85L76 75Z',G),85,85,60*i))+o(85,85,18,G,D,2)+gem(85,85,.45)
const claw=loop(3,i=>t(p('M4 157Q59 26 146 17Q72 56 4 157',W)+l('M11 133Q63 48 124 26',A,1),60+i*23,67+i*18,0,.91))
const boot=p('M60 13L121 22L90 99L139 123L148 142L49 142L30 117L58 90Z',B,D,4)+p('M44 98L89 111L99 98L142 124L147 135H55Z',G)+loop(3,i=>p('M'+(53-i*6)+' '+(24+i*19)+'l60 5 -5 14 -57 -7Z',G,D,2))+gem(70,84,.48)
const icons={
 sk03:t(wings,85,84,0,1.12)+t(shield,85,90,0,.78)+star(70,45,.7),sk04:gate,
 pa14:t(disc,105,52,28,.62)+palm+star(72,76,.7),
 sk68:l('M-5 93Q65 160 182 36',A,8)+t(disc,88,81,40,.99)+l('M-9 133Q67 187 180 64M-10 119Q86 186 174 58',L,2.5)+star(40,109,.8),
 sk69:claw,sk70:t(slash,78,75,10,1.1)+t(boot,66,67,-26,.8)+t(disc,109,119,-20,.54)+star(85,110),
 sk71:t(wings,84,75,0,1.1)+p('M47 36L76 49L85 29L97 49L124 36L111 85L85 136L59 85Z',G)+p('M61 60L81 76L85 106L91 74L109 58L97 97L85 138L74 97Z',D)+star(83,126,1.3)+l('M2 139L85 130L161 145',L,3),
 sk72:t(slash,78,98,0,1.3)+t(boot,90,90,-61,1.03)+star(142,65,.75),
 pa18:t(plume,85,54,0,.79)+palm+star(70,85,.64),
 sk88:meteor,sk89:ring()+loop(8,i=>t(p('M84 1L92 58L85 76L77 59Z',W),85,85,45*i))+t(plume,85,91,0,.72)+star(85,88,1.6),
 sk90:t(plume,52,94,-29,1.15)+t(boot,95,82,19,.95)+star(116,133,.67),
 sk91:bird,sk92:loop(3,i=>t(meteor,28+i*52,60+i%2*34,0,i===1?.84:.48))+l('M5 150L59 137L84 144L135 122L175 142',L,3)+star(60,139,1.2)
}
const flower=loop(7,i=>t(p('M85 90Q37 48 85 17Q129 51 85 90',B)+l('M85 90L85 33',A,1),85,85,i*360/7))+gem(85,87,.6)
const thorn=p('M17 147Q44 111 69 105L45 75L79 91L95 72L84 42L105 63L147 15L122 70L152 63L106 91L117 126L89 103Z',G,D,3)+l('M22 142Q84 99 134 36')
const hedge=loop(3,i=>t(thorn,39+i*43,100-(i%2)*24,-39,.8))
const bow=p('M109 5Q4 85 109 165Q43 85 109 5',G)+l('M109 7L140 85L109 162',A)+p('M140 81H45L52 72L14 85L52 98L45 89H140L160 100L155 85L160 70Z',G)
const arrow=p('M82 38V116L72 145L85 136L98 145L88 116V38L103 57L85 11L67 57Z',G)+l('M85 19V138',L,1)
const moth=loop(2,i=>'<g transform="translate('+(i?170:0)+' 0) scale('+(i?-1:1)+' 1)">'+p('M85 81Q50 14 9 19Q13 73 53 81Q23 87 43 144Q82 121 85 81Z',B)+p('M79 84L26 37L50 76L75 81L53 120L74 105Z',G)+o(40,53,9,W)+l('M85 72Q80 37 60 33')+'</g>')+gem(85,85,.7)
const lamp=p('M44 44L85 20L126 44L111 126L85 148L59 126Z',B)+p('M54 53L116 53L104 118H66Z',W)+p('M32 51L85 16L138 51ZM47 119H123L85 145Z',G,D,2)+l('M85 54V118',G,4)+star(79,93,.78)
const bell=p('M26 122Q47 92 46 62C46 8 124 8 124 62Q123 92 144 122Z',G)+o(85,130,15,W)+p('M19 124Q85 90 151 124Q85 146 19 124Z',D)+gem(85,74,.59)+l('M50 79Q85 70 120 79',L)
const note=p('M67 104V27L147 10V99C146 125 91 134 99 100Q107 82 135 84V49L80 61V120C78 156 9 162 23 121Q32 99 67 104Z',G,D,3)+l('M73 111V34L139 19',L)
const chord=loop(5,i=>l('M-4 '+(59+i*10)+'Q45 '+(5+i*16)+' 90 '+(94+i*12)+'T176 '+(25+i*9),i===2?L:B,i===2?4:2))
const wave=p('M-9 120C9 -6 185 -28 142 94Q124 64 107 103Q122 42 78 88Q44 136 169 117Q93 188 -9 120',B)+p('M2 110Q54 -7 136 49Q90 28 66 69L76 42L46 77L54 54Z',W)+l('M4 124Q78 163 140 124M3 117Q86 138 111 125',A)
const ripple=loop(3,i=>'<ellipse cx="85" cy="108" rx="'+(35+i*21)+'" ry="'+(13+i*12)+'" fill="none" stroke="url(#hot)" stroke-width="4"/>')
const burst=loop(10,i=>t(p('M85 6L92 49L85 70L79 49Z',G),85,85,36*i))
const fan=(a,n,step,z)=>loop(n,i=>t(a,85,85,(i-(n-1)/2)*step,z))
Object.assign(icons,{
 sk47:wing+t(flower,93,88,-9,.94),sk52:claw+t(sword,84,87,44,1.09)+star(48,124),
 sk38:t(arrow,89,83,206,1.16)+star(55,143)+ripple.replaceAll('108','143'),sk40:ring()+t(bow,86,84,25,.89)+star(44,70),
 sk55:t(moth,85,62,0,.87)+palm,sk67:t(slash,85,110)+t(moth,85,72,31,.87),
 pa15:t(shield,85,88,0,.81)+thorn,sk73:t(thorn,105,79,10)+t(thorn,64,90,-108)+gem(81,83,.68),sk74:t(hedge,85,90,180)+t(flower,85,80,0,.74),
 sk75:hedge,sk76:burst+t(flower,85,85,0,.84),sk77:t(hedge,85,76,180)+star(85,76,1.35),
 pa16:o(85,85,62,D)+ring(56)+t(gem(),85,87,0,.82)+t(sword,85,84,-45,.8),
 sk78:t(plume,85,107,0,1.17)+t(sword,88,75,-159,1.16),
 sk79:fan(sword,2,78,1)+star(85,80,.86),sk80:t(slash,85,95,-8,1.05)+t(sword,85,84,-131,1.17)+star(30,127),
 sk81:t(gate,85,80,0,.92)+t(plume,85,102,0,1.05),sk82:p('M0 148L41 64L61 84L85 19L123 97L145 68L170 149Z',B)+t(slash,83,95,-16,1.32)+star(90,67),
 pa17:wings+arrow,sk83:t(arrow,85,85,180,1.13)+ripple+star(85,130),
 sk84:ring(66)+loop(5,i=>l('M'+(32+i*21)+' 36l0 97 M36 '+(32+i*21)+'h97',G,3))+t(arrow,85,87,40,.95),
 sk85:t(wing,128,71,5,1.63)+t(wing,120,121,4,1.2)+star(96,80),
 sk86:loop(7,i=>star(31+i*18,75+Math.cos(i*2)*40,.5+i%3*.26))+t(slash,85,100),
 sk87:fan(arrow,5,25,.98)+star(85,105),
 pa19:lamp+star(127,69,.8),sk93:t(lamp,85,54,15,.7)+palm,
 sk94:loop(2,i=>t(o(85,85,70,'none',L),85,85,0,1-i*.09))+t(bell,85,80,12,.84),
 sk95:shield+t(lamp,85,79,0,.66),sk96:loop(3,i=>t(lamp,31+i*54,83,0,i===1?1:.52)),
 sk97:t(slash,85,115)+t(moth,85,66,15,.86)+t(lamp,112,112,0,.5),
 pa20:chord+t(note,90,87,0,.82),sk98:chord+t(arrow,87,85,56,1.2)+star(133,59),
 sk99:fan(slash,3,67,.82)+t(note,85,85,0,.59),sk100:t(boot,85,85,15,.9)+chord,
 sk101:burst+loop(3,i=>t(note,48+42*i,63+i%2*49,11*i,.52)),sk102:chord+claw+star(85,90,1.34),
 pa21:ripple+t(wave,80,68),sk103:wave+star(110,51),sk104:o(85,85,62,B)+ring()+loop(4,i=>l('M'+(46+26*i)+' 40v89',G,5))+star(98,65),
 sk105:t(wave,85,80,180)+t(wave,85,94,0,.66),sk106:ripple+p('M85 145Q86 70 24 70L11 17Q57 16 85 62Q108 18 159 17L146 70Q85 81 85 145',B)+l('M21 24Q68 46 85 81Q123 29 149 24',L,4),
 sk107:ripple+t(wave,85,67,14,.92)+gem(85,78,.6)
})
async function draw(id,c,shape){
 seed=+id.slice(2)+13
 const grad=(id,colors)=>`<linearGradient id="${id}" x2=".8" y2="1">${colors.map((color,i)=>`<stop offset="${i/(colors.length-1)}" stop-color="${color}"/>`).join('')}</linearGradient>`
 const halo=`<radialGradient id="a"><stop stop-color="${c}"/><stop offset="1" stop-color="#070614"/></radialGradient>`
 const grain=loop(86,i=>t(l('M85 28Q75 -6 121 -31',i%3?c:A,.35+rand()*1.8),85,85,i*23,.38+rand()))
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="510" height="510" viewBox="0 0 170 170"><defs>${halo+grad('hot',[c,'#ffaf43','#fff9d3',c])+grad('gold',['#673224','#ffc878','#fffbd0','#c06b31','#5b2a23','#ffcd71'])+grad('body',['#140f20',c,'#4d1830','#100c20'])}</defs><rect width="170" height="170" fill="url(#a)"/><g opacity=".34">${grain}</g>${spark()+shape}</svg>`
 const base=await sharp(Buffer.from(svg)).resize(340).removeAlpha().raw().toBuffer()
 const blurred=await sharp(base,{raw:{width:340,height:340,channels:3}}).blur(8).raw().toBuffer()
 const grainMap=Array.from({length:340*340},()=>rand()-.5)
 for(let y=0;y<340;y++)for(let x=0;x<340;x++){
  const n=(x,y)=>grainMap[(x+340*y)%grainMap.length]
  let fog=0
  for(const s of [1,2,4,8,16,32]){let i=x/s|0,j=y/s|0,u=x/s-i,v=y/s-j;fog+=((1-u)*n(i,j)+u*n(i+1,j))*(1-v)+((1-u)*n(i,j+1)+u*n(i+1,j+1))*v}
  const fade=Math.max(.32,1.02-((x-170)**2+(y-170)**2)/65000)
  for(let k=(x+340*y)*3;k<(x+340*y)*3+3;k++){
   const a=base[k],b=blurred[k]
   base[k]=Math.min(255,Math.max(0,((a-19)*.97+b*b/1300+8)*(1+fog*.14)*fade+fog*8))
  }
 }
 await sharp(base,{raw:{width:340,height:340,channels:3}}).resize(170).sharpen({sigma:1}).webp({quality:95}).toFile('public/'+id+'.webp')
}
for(let [i,n] of roster.entries()){
 if(!icons['pa'+(14+i)])continue; if(process.argv[2]==='sample'&&![1,8].includes(n))continue
 const h=data.heroes[n-1],b=h.second
 for(const [j,s] of [...b.skills,b.mastery,b.passiveSkill].entries()){
  let id=j===5?'pa'+(14+i):'sk'+(68+i*5+j)
  await draw(id,colors[i],icons[id]);s.icon=id
 }
 for(const s of [...h.skills,h.mastery])if(icons[s.icon])await draw(s.icon,['#e96238','#e2638a','#f44823','#fdba43','','#a963e3'][i],icons[s.icon])
}
fs.writeFileSync('src/design.json',JSON.stringify(data,null,2)+'\n')
