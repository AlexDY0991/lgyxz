/** Painted effect sheets (black ground, drawn with 'lighter') laid over the
 * procedural effects in sorcery.js. So far Longge's set: shield bash, guard
 * dome and its rebound ring, the charge trail, the wings and their quake,
 * his basic swing and his hit sparks.
 * All coordinates are map units around the event, as in sorcery.js. */
import { link, S } from './core.js'

const names=['fxbash','fxarc','fxcharge','fxwings','fxquake','fxguard','fxring','fxspark']
const pics={}
const pic=n=>{
 let i=pics[n]
 if(!i){i=pics[n]=new Image();i.decoding='async';i.src=link(n)}
 return i.complete&&i.naturalWidth?i:null
}
/** True once the sheet can be drawn, so its hand-drawn stand-in can step aside. */
export const painted=n=>!!pic(n)
export const preloadDecals=()=>{if(typeof Image!=='undefined')names.forEach(pic)}
const out=x=>1-(1-Math.min(1,Math.max(0,x)))**3
const clamp01=x=>Math.min(1,Math.max(0,x))
// Rise over the first `a` of the life, fall over the last `b`.
const swell=(k,a,b)=>clamp01(k/a)*clamp01((1-k)/b)
/** Draws img with the point (ax, ay), as fractions of its size, at the origin. */
function put(g,img,ax,ay,w,alpha){
 if(alpha<=.003)return
 const h=w*img.naturalHeight/img.naturalWidth
 const a=g.globalAlpha;g.globalAlpha=a*Math.min(1,alpha)
 g.drawImage(img,-ax*w,-ay*h,w,h)
 g.globalAlpha=a
}
const longge=e=>e.hero===1||e.basic===1||typeof e.key==='string'&&e.key.startsWith('H01')

export function decal(g,e,k,t,x,y,floor){
 if(!longge(e))return
 g.save()
 switch(e.type){
 case 'slash':{
  const a=Math.PI*.5-e.a
  if(e.key==='H01Q'&&floor){
   // The fan's apex sits at (.186,.273); its axis leaves at .626 rad.
   const img=pic('fxbash')
   if(img){
    g.scale(1,S);g.rotate(a-.626)
    put(g,img,.186,.273,e.r*(.62+.43*out(k*1.6))/.566,swell(k,.07,.5)*.8)
   }
  }else if(e.basic===1&&!floor){
   // A crescent around its own centre (.5,-.344): turn it to face the swing.
   const img=pic('fxarc'),sgn=e.flip?-1:1
   if(img){
    g.translate(0,-11);g.scale(1,S);g.rotate(a-Math.PI/2+sgn*(-.42+.52*out(k*1.5)))
    if(e.flip)g.scale(-1,1)
    put(g,img,.5,-.344,e.r*(e.heavy?1.12:.98)/.84,swell(k,.06,.7)*(e.heavy?1.15:.95))
   }
  }
  break
 }
 case 'rush':
  if(e.key==='H01E'&&!floor){
   const img=pic('fxcharge'),d=Math.hypot(x,y)
   if(img&&d>1){
    const p=out(k*1.7)
    g.translate(x*p,y*p-8);g.rotate(Math.atan2(y,x))
    put(g,img,.93,.48,Math.max(26,d*p)/.82,swell(k,.04,.55))
   }
  }
  break
 case 'cast':
  if(e.key==='H01R'&&floor){
   // Spread behind him: the floor layer is drawn under the 3D units.
   const img=pic('fxwings'),open=out(t*2.6)
   if(img){
    g.translate(x,y-20);g.scale(1+.05*Math.sin(t*4.3),1)
    put(g,img,.5,.4,128*(.45+.55*open),clamp01(t*3)*clamp01((1-k)*5/.7)*.82)
   }
  }else if(e.key==='H01W'&&!floor){
   const img=pic('fxguard'),a=Math.PI/2-e.a
   if(img){
    g.translate(x+9*Math.cos(a),y+9*S*Math.sin(a)-11)
    put(g,img,.5,.5,30*(.8+.2*out(t*4)),clamp01(t*4)*clamp01((1-k)*2/.3)*(.5+.08*Math.sin(t*7)))
   }
  }
  break
 case 'burst':case 'nova':
  if(!floor)break
  if(e.key==='H01R'){
   const img=pic('fxquake')
   if(img)put(g,img,.5,.48,2*e.r/.84*(.72+.28*out(k*2)),swell(k,.05,.6))
  }else if(e.key==='H01W'){
   const img=pic('fxring')
   if(img)put(g,img,.5,.48,2*e.r/.89*(.35+.65*out(k*1.4)),swell(k,.04,.7))
  }
  break
 case 'hit':
  if(!floor&&e.hero===1){
   const img=pic('fxspark')
   if(img){
    g.translate(0,-9);g.rotate(e.salt||0)
    put(g,img,.49,.47,(e.r||14)*1.5*(e.crit?1.45:1)*(.55+.6*out(k*2)),(1-k)**1.4)
   }
  }
  break
 }
 g.restore()
}
