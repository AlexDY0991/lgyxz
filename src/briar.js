import {S} from './core.js'
import {inside} from './combat.js'

// The ground texture can disappear under the stag during a rebound. Keep
// the rim steady and mark the player's feet even where two patches overlap.
// Position, time and radius come from the frame used to draw the floor.
export function briarRims(v,g,frame){
 if(!frame.fields?.length)return false
 const me=frame.me
 let touched=false
 for(const f of frame.fields){
  if(f.type!=='briar'||!f.damage||f.start>frame.t||f.end<frame.t)continue
  const [x,y]=v.screen(f),r=f.r*v.scale
  if(x+r<0||x-r>v.W||y+r*S<0||y-r*S>v.H)continue
  const contact=me&&!me.dead&&inside(me,f,f.r)
  if(contact)touched=true
  g.save()
  g.translate(x,y);g.scale(1,S)
  g.globalAlpha=contact?.96:.68
  // The thin red edge is the patch itself. A player's collision radius
  // can still touch it when their centre has crossed the edge.
  g.beginPath();g.arc(0,0,r,0,Math.PI*2)
  g.lineWidth=4;g.strokeStyle='#371124';g.stroke()
  g.lineWidth=2;g.strokeStyle=contact?'#ff9655':'#ff6950';g.stroke()
  for(let i=0;i<12;i++){
   g.rotate(Math.PI/6)
   g.beginPath();g.moveTo(-3.4,r);g.lineTo(0,r-7);g.lineTo(3.4,r);g.closePath()
   g.fillStyle=contact?'#ffe2a1':'#ff9a6c';g.fill()
  }
  g.restore()
 }
 if(touched){
  const [x,y]=v.screen(me),r=Math.max(9,(me.radius||5)*v.scale)
  g.save();g.translate(x,y);g.scale(1,S)
  g.beginPath();g.arc(0,0,r,0,Math.PI*2)
  g.strokeStyle='#371124';g.lineWidth=5;g.stroke()
  g.strokeStyle='#fff0b1';g.lineWidth=2;g.stroke()
  for(let i=0;i<4;i++){
   g.rotate(Math.PI/2)
   g.beginPath();g.moveTo(-5,r+8);g.lineTo(0,r+2);g.lineTo(5,r+8)
   g.lineWidth=5;g.strokeStyle='#4a1325';g.stroke()
   g.lineWidth=3;g.strokeStyle='#ff6a36';g.stroke()
  }
  g.restore()
 }
 return touched
}
