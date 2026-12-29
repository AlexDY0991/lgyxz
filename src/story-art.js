/** What a story leaves on the ground: footprints in the sand. Drawn on the
 * floor canvas, so people walk over them. */
import {S} from './core.js'

const oval=(g,x,y,rx,ry)=>{g.moveTo(x+rx,y);g.ellipse(x,y,rx,ry,0,0,Math.PI*2)}
/** One shoe: the ball and the heel. `cut`: a corner of the sole is missing. */
function sole(g,cut){
 g.beginPath();oval(g,0,-1.5,1.55,2.35);oval(g,0,2.75,1.18,1.45)
 if(cut){g.moveTo(-1.8,-4.2);g.lineTo(-.1,-3.9);g.lineTo(-1.7,-1.5);g.closePath()}
}
/** prints: [x, y, facing, side, size, light 0–1, '#colour', cut]. */
export function footprints(g,vis,list){
 if(!list?.length)return
 const s=vis.scale,W=vis.W,H=vis.H
 for(const [X,Y,a,side,size,lit,c,cut] of list){
  const [x,y]=vis.screen({x:X,y:Y});if(x<-20||y<-20||x>W+20||y>H+20)continue
  g.save();g.translate(x,y);g.scale(s,s*S);g.rotate(Math.PI-a);g.translate(side*2.3,0);g.scale(size*side,size)
  // The far wall of the print catches the light, the near one is in shade.
  g.save();g.translate(.35,.75);sole(g,cut);g.fillStyle='rgba(255,240,214,.16)';g.fill('evenodd');g.restore()
  sole(g,cut);g.fillStyle='rgba(20,17,30,.46)';g.fill('evenodd')
  if(lit>.01){
   g.globalCompositeOperation='lighter';g.globalAlpha=lit;g.shadowColor=c;g.shadowBlur=9*lit;g.fillStyle=c;sole(g,cut);g.fill('evenodd')
  }
  g.restore()
 }
}
